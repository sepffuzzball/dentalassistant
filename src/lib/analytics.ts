import "server-only";
import { prisma } from "./db";
import { getSessionPractice } from "./tenant";
import { calculateProfitability } from "./profitability";
import Decimal from "decimal.js";
import { getRecommendations } from "./recommendations";

// Helper: get latest effective rate/cost for a specific date
async function getEffectiveRates(practiceId: string, date: Date) {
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

// Helper: date range for month of given date
function monthToRange(date: Date): [Date, Date] {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return [start, end];
}

function decimalToNumber(d: Decimal): number {
  return new Decimal(d).toNumber();
}

// Pure allocation helper exported for testing
export function allocateProcedureShares(
  totalRevenue: Decimal,
  totalProfit: Decimal,
  totalMinutes: number,
  quantities: Decimal[],
): { revenueShares: Decimal[]; profitShares: Decimal[]; minuteShares: Decimal[] } {
  const totalQuantity = quantities.reduce((acc, q) => acc.plus(q), new Decimal(0));
  const shares = quantities.map((q) => q.div(totalQuantity));
  return {
    revenueShares: shares.map((s) => totalRevenue.times(s)),
    profitShares: shares.map((s) => totalProfit.times(s)),
    minuteShares: shares.map((s) => new Decimal(totalMinutes.toString()).times(s)),
  };
}

export async function getDashboard() {
  const practiceId = await getSessionPractice();
  const now = new Date();
  const [monthStart, monthEnd] = monthToRange(now);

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

  // Build per-appointment profitability
  const anon = await Promise.all(
    appointments.map(async (apt) => {
      const { costs, rates, overheads } = await getEffectiveRates(practiceId, apt.date);

      const procCostMap = new Map<string, { supplyCost: Decimal; labCost: Decimal }>();
      for (const cost of costs) {
        if (!procCostMap.has(cost.procedureId)) {
          procCostMap.set(cost.procedureId, {
            supplyCost: new Decimal(cost.supplyCost),
            labCost: new Decimal(cost.labCost),
          });
        }
      }

      const rateMap = new Map<string, Decimal>();
      for (const r of rates) {
        if (!rateMap.has(r.role)) {
          rateMap.set(r.role, new Decimal(r.hourlyRate));
        }
      }
      const doctorRate = rateMap.get("DOCTOR") ?? new Decimal(96.9);
      const assistantRate = rateMap.get("ASSISTANT") ?? new Decimal(36);
      const hygienistRate = rateMap.get("HYGIENIST") ?? new Decimal(54);

      const monthlyClinicalCapacity = 103.2;
      const totalOverhead = monthlyOverhead(overheads);
      const overheadPerHour = new Decimal(monthlyClinicalCapacity).isZero()
        ? new Decimal(0)
        : totalOverhead.div(monthlyClinicalCapacity);

      const procedureData = apt.appointmentProcedures.map((ap) => {
        const proc = procCostMap.get(ap.procedure.id);
        return {
          supplyCost: proc?.supplyCost ?? new Decimal(0),
          labCost: proc?.labCost ?? new Decimal(0),
          quantity: Number(ap.quantity),
        };
      });

      // Compute totalQuantity as Decimal sum
      const totalQuantityDecimal = apt.appointmentProcedures.reduce(
        (acc, ap) => acc.plus(new Decimal(ap.quantity.toString())),
        new Decimal(0),
      );
      const totalQuantity = totalQuantityDecimal;

      const profitability = calculateProfitability(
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
          overheadPerHour,
          monthlyClinicalCapacity,
        },
      );

      return { ...profitability, appointment: apt, totalQuantity };
    }),
  );

  // Aggregate totals
  let totalRevenue = new Decimal(0);
  let totalCost = new Decimal(0);
  let totalProfit = new Decimal(0);
  let productiveMinutes = 0;

  for (const a of anon) {
    totalRevenue = totalRevenue.plus(a.revenue);
    totalCost = totalCost.plus(a.cost);
    totalProfit = totalProfit.plus(a.profit);
    productiveMinutes += a.appointment.scheduledMinutes;
  }

  const margin = totalRevenue.isZero() ? null : decimalToNumber(totalProfit.div(totalRevenue).times(100));

  // Procedure-level aggregates with profitPerHour
  const procedureMap: Record<string, {
    revenue: Decimal;
    profit: Decimal;
    hours: number;
    volume: number;
  }> = {};
  for (const a of anon) {
    for (const ap of a.appointment.appointmentProcedures) {
      const cdt = ap.procedure.cdtCode;
      // Allocate by quantity / totalQuantity, not by link count
      const quantityDecimal = new Decimal(ap.quantity.toString());
      const share = quantityDecimal.div(a.totalQuantity);
      if (!procedureMap[cdt]) {
        procedureMap[cdt] = { revenue: new Decimal(0), profit: new Decimal(0), hours: 0, volume: 0 };
      }
      procedureMap[cdt].revenue = procedureMap[cdt].revenue.plus(a.revenue.times(share));
      procedureMap[cdt].profit = procedureMap[cdt].profit.plus(
        a.profit.times(share),
      );
      // Do NOT assign full duration to every procedure; allocate by share
      procedureMap[cdt].hours += a.appointment.scheduledMinutes / 60 * Number(share);
      procedureMap[cdt].volume += Number(ap.quantity);
    }
  }

  const procedureChart = Object.entries(procedureMap).map(([cdt, data]) => {
    const profitPerHour = data.hours > 0 ? decimalToNumber(data.profit.div(data.hours)) : 0;
    const marginNum = data.revenue.isZero() ? 0 : decimalToNumber(data.profit.div(data.revenue).times(100));
    return {
      name: cdt,
      revenue: decimalToNumber(data.revenue),
      profit: decimalToNumber(data.profit),
      margin: marginNum,
      profitPerHour,
      volume: data.volume,
    };
  });

  // Insurance-level aggregates
  const insuranceMap: Record<string, {
    revenue: Decimal;
    profit: Decimal;
    appointments: number;
  }> = {};
  for (const a of anon) {
    const plan = a.appointment.insurancePlan?.name ?? "None";
    if (!insuranceMap[plan]) {
      insuranceMap[plan] = { revenue: new Decimal(0), profit: new Decimal(0), appointments: 0 };
    }
    insuranceMap[plan].revenue = insuranceMap[plan].revenue.plus(a.revenue);
    insuranceMap[plan].profit = insuranceMap[plan].profit.plus(a.profit);
    insuranceMap[plan].appointments += 1;
  }

  const insuranceChart = Object.entries(insuranceMap).map(([plan, data]) => {
    const marginNum = data.revenue.isZero() ? 0 : decimalToNumber(data.profit.div(data.revenue).times(100));
    return {
      name: plan,
      revenue: decimalToNumber(data.revenue),
      profit: decimalToNumber(data.profit),
      margin: marginNum,
    };
  });

  // Cost breakdown from last appointment as primitive values
  const lastAppt = anon.length > 0 ? anon[anon.length - 1] : null;
  const costChart = lastAppt
    ? [
        { name: "Doctor", value: decimalToNumber(lastAppt.detailedCosts.doctor) },
        { name: "Assistant", value: decimalToNumber(lastAppt.detailedCosts.assistant) },
        { name: "Hygienist", value: decimalToNumber(lastAppt.detailedCosts.hygienist) },
        { name: "Supplies", value: decimalToNumber(lastAppt.detailedCosts.supplies) },
        { name: "Labs", value: decimalToNumber(lastAppt.detailedCosts.labs) },
        { name: "Overhead", value: decimalToNumber(lastAppt.detailedCosts.overhead) },
      ]
    : [];

  // Trend chart (last 5 appointments as primitives)
  const trendChart = anon.slice(-5).reverse().map((a) => {
    const dateStr = a.appointment.date.toISOString().split("T")[0];
    return {
      date: dateStr,
      revenue: decimalToNumber(a.revenue),
      profit: decimalToNumber(a.profit),
    };
  });

  // Recommendations
  const recommendations = await getRecommendations();

  return {
    totalRevenue: decimalToNumber(totalRevenue),
    totalCost: decimalToNumber(totalCost),
    totalProfit: decimalToNumber(totalProfit),
    margin,
    productiveHours: productiveMinutes / 60,
    procedureChart,
    insuranceChart,
    costChart,
    trendChart,
    recommendations,
  };
}
