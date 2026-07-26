import "server-only";
import { prisma } from "./db";
import { getSessionPractice } from "./tenant";
import Decimal from "decimal.js";
import { calculateProfitability } from "./profitability";

function monthToRange(date: Date): [Date, Date] {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return [start, end];
}

async function getEffectiveCosts(practiceId: string, date: Date) {
  const costs = await prisma.procedureCost.findMany({
    where: {
      practiceId,
      effectiveFrom: { lte: date },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gte: date } },
      ],
    },
    orderBy: { effectiveFrom: "desc" },
  });

  const rates = await prisma.laborRate.findMany({
    where: {
      practiceId,
      effectiveFrom: { lte: date },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gte: date } },
      ],
    },
    orderBy: { effectiveFrom: "desc" },
  });

  const overheads = await prisma.overheadExpense.findMany({
    where: {
      practiceId,
      effectiveFrom: { lte: date },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gte: date } },
      ],
    },
    orderBy: [{ category: "asc" }, { effectiveFrom: "desc" }],
  });

  return { costs, rates, overheads };
}

function monthlyOverhead(overheads: Array<{ category: string; monthlyAmount: Decimal }>): Decimal {
  const catMap = new Map<string, Decimal>();
  for (const o of overheads) {
    if (!catMap.has(o.category)) {
      catMap.set(o.category, o.monthlyAmount);
    }
  }
  let total = new Decimal(0);
  catMap.forEach((val) => {
    total = total.plus(val);
  });
  return total;
}

export async function getRecommendations(): Promise<string[]> {
  const practiceId = await getSessionPractice();
  const now = new Date();
  const [monthStart, monthEnd] = monthToRange(now);

  // Fetch all procedures
  const procedures = await prisma.procedure.findMany({
    where: { practiceId },
  });

  // Fetch all appointments for the month
  const appointments = await prisma.appointment.findMany({
    where: {
      practiceId,
      status: "COMPLETED",
      date: { gte: monthStart, lt: monthEnd },
    },
    include: {
      provider: true,
      insurancePlan: true,
      appointmentProcedures: {
        include: { procedure: true },
      },
    },
  });

  // Group appointments by procedure to compute per-procedure profitability
  const procRevenueMap: Record<string, Decimal> = {};
  const procProfitMap: Record<string, Decimal> = {};
  const procVolume: Record<string, number> = {};
  const planMap: Record<string, { revenue: Decimal; count: number }> = {};

  for (const apt of appointments) {
    // Compute profitability for this appointment
    const { costs, rates, overheads } = await getEffectiveCosts(practiceId, apt.date);

    // Procedure cost lookup (first row per key only)
    const procCostLookup = new Map<string, { supplyCost: Decimal; labCost: Decimal }>();
    for (const cost of costs) {
      if (!procCostLookup.has(cost.procedureId)) {
        procCostLookup.set(cost.procedureId, {
          supplyCost: cost.supplyCost,
          labCost: cost.labCost,
        });
      }
    }

    // Labor rates (first row per role)
    const rateMap = new Map<string, Decimal>();
    for (const r of rates) {
      if (!rateMap.has(r.role)) {
        rateMap.set(r.role, r.hourlyRate);
      }
    }
    const doctorRate = rateMap.get("DOCTOR") ?? new Decimal(96.9);
    const assistantRate = rateMap.get("ASSISTANT") ?? new Decimal(36);
    const hygienistRate = rateMap.get("HYGIENIST") ?? new Decimal(54);
    const totalOverhead = monthlyOverhead(overheads);

    const procedureData = apt.appointmentProcedures.map((ap) => {
      const proc = procCostLookup.get(ap.procedure.id);
      return {
        supplyCost: proc?.supplyCost ?? new Decimal(0),
        labCost: proc?.labCost ?? new Decimal(0),
        quantity: Number(ap.quantity),
      };
    });

    const result = calculateProfitability(
      {
        appointmentType: apt.appointmentType as "DOCTOR" | "HYGIENE",
        status: apt.status,
        scheduledMinutes: apt.scheduledMinutes,
        doctorExamMinutes: apt.doctorExamMinutes,
        assistantCount: apt.assistantCount,
        expectedRevenue: new Decimal(apt.expectedRevenue),
      },
      {
        procedures: procedureData,
        laborRates: {
          doctor: doctorRate,
          assistant: assistantRate,
          hygienist: hygienistRate,
        },
        overheadPerHour: totalOverhead.div(103.2),
        monthlyClinicalCapacity: 103.2,
      },
    );

    // Compute totalQuantity as Decimal sum
    const totalQuantityDecimal = apt.appointmentProcedures.reduce(
      (acc, ap) => acc.plus(new Decimal(ap.quantity.toString())),
      new Decimal(0),
    );
    const totalQuantity = totalQuantityDecimal;

    // Per-procedure - allocate by quantity / totalQuantity, not by link count
    for (const ap of apt.appointmentProcedures) {
      const cdt = ap.procedure.cdtCode;
      const quantityDecimal = new Decimal(ap.quantity.toString());
      const share = quantityDecimal.div(totalQuantity);
      if (!procRevenueMap[cdt]) {
        procRevenueMap[cdt] = new Decimal(0);
        procProfitMap[cdt] = new Decimal(0);
        procVolume[cdt] = 0;
      }
      procRevenueMap[cdt] = procRevenueMap[cdt].plus(result.revenue.times(share));
      procProfitMap[cdt] = procProfitMap[cdt].plus(
        result.profit.times(share),
      );
      procVolume[cdt] += Number(ap.quantity);
    }

    // Per insurance plan
    const plan = apt.insurancePlan?.name ?? "None";
    if (!planMap[plan]) {
      planMap[plan] = { revenue: new Decimal(0), count: 0 };
    }
    planMap[plan].revenue = planMap[plan].revenue.plus(new Decimal(apt.expectedRevenue));
    planMap[plan].count += 1;
  }

  const recommendations: string[] = [];

  // 1. Check procedures with missing cost data
  for (const proc of procedures) {
    const { costs } = await getEffectiveCosts(practiceId, now);
    const costMap = new Map<string, typeof costs[0]>();
    for (const c of costs) {
      if (!costMap.has(c.procedureId)) {
        costMap.set(c.procedureId, c);
      }
    }
    const cost = costMap.get(proc.id);
    if (!cost || (cost.supplyCost.isZero() && cost.labCost.isZero())) {
      recommendations.push(`Missing cost data for procedure ${proc.cdtCode} ${proc.name}`);
    }
  }

  // 2. Check loss-making or low-margin procedures
  for (const [cdt, revenue] of Object.entries(procRevenueMap)) {
    const profit = procProfitMap[cdt];
    if (revenue.isZero()) continue;
    const margin = profit.dividedBy(revenue).times(100).toNumber();
    if (margin < 0) {
      recommendations.push(`Loss-making procedure ${cdt} - consider pricing or cost review`);
    } else if (margin < 10) {
      recommendations.push(`Low margin procedure ${cdt} (${margin.toFixed(1)}%) - review pricing or costs`);
    }
  }

  // 3. Check low-margin insurance plans
  for (const [plan, data] of Object.entries(planMap)) {
    if (data.revenue.isZero()) continue;
    const avgRevenue = data.revenue.div(data.count);
    if (avgRevenue.lt(new Decimal(200))) {
      recommendations.push(`Review ${plan} plan - revenue per appointment ${avgRevenue.toFixed(0)} may be low`);
    }
  }

  // 4. Check overhead pressure
  const totalMonthlyOverhead = await prisma.overheadExpense.aggregate({
    where: {
      practiceId,
      effectiveFrom: { lte: monthStart },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gte: monthStart } },
      ],
    },
    _sum: { monthlyAmount: true },
  });
  if (totalMonthlyOverhead._sum.monthlyAmount) {
    const totalOverheadVal = new Decimal(totalMonthlyOverhead._sum.monthlyAmount);
    const productiveHours = appointments.reduce((acc, a) => acc + a.scheduledMinutes / 60, 0);
    if (productiveHours > 0) {
      const perHour = totalOverheadVal.div(productiveHours);
      if (perHour.gt(new Decimal(400))) {
        recommendations.push(`High overhead per clinical hour ${perHour.toFixed(0)} - review admin/IT/G&A costs`);
      }
    }
  }

  // 5. Check cancelled procedures missing cost
  const cancelledAppointments = await prisma.appointment.findMany({
    where: { practiceId, status: "CANCELLED" },
    include: {
      appointmentProcedures: {
        include: { procedure: true },
      },
    },
  });
  for (const apt of cancelledAppointments) {
    const { costs } = await getEffectiveCosts(practiceId, apt.date);
    const costMap = new Map<string, typeof costs[0]>();
    for (const c of costs) {
      if (!costMap.has(c.procedureId)) {
        costMap.set(c.procedureId, c);
      }
    }
    for (const ap of apt.appointmentProcedures) {
      const cost = costMap.get(ap.procedureId);
      if (!cost || (cost.supplyCost.isZero() && cost.labCost.isZero())) {
        recommendations.push(`Missing cost for cancelled procedure ${ap.procedure.cdtCode} ${ap.procedure.name}`);
      }
    }
  }

  return recommendations;
}
