import "server-only";
import Decimal from "decimal.js";

export function calculateProfitability(
  appointment: {
    appointmentType: "DOCTOR" | "HYGIENE";
    status: string;
    scheduledMinutes: number;
    doctorExamMinutes: number;
    assistantCount: number;
    expectedRevenue: Decimal;
  },
  costData: {
    procedures: Array<{ supplyCost: Decimal; labCost: Decimal; quantity: number }>;
    laborRates: { doctor: Decimal; assistant: Decimal; hygienist: Decimal };
    overheadPerHour: Decimal;
    monthlyClinicalCapacity: number;
  },
): {
  revenue: Decimal;
  cost: Decimal;
  profit: Decimal;
  margin: Decimal | null;
  detailedCosts: {
    doctor: Decimal;
    assistant: Decimal;
    hygienist: Decimal;
    supplies: Decimal;
    labs: Decimal;
    overhead: Decimal;
  };
  warnings: string[];
} {
  if (appointment.status === "CANCELLED") {
    return {
      revenue: new Decimal(0),
      cost: new Decimal(0),
      profit: new Decimal(0),
      margin: null,
      detailedCosts: {
        doctor: new Decimal(0),
        assistant: new Decimal(0),
        hygienist: new Decimal(0),
        supplies: new Decimal(0),
        labs: new Decimal(0),
        overhead: new Decimal(0),
      },
      warnings: [],
    };
  }

  const revenue = appointment.expectedRevenue;

  // Doctor hours
  let doctorMinutes: number;
  if (appointment.appointmentType === "HYGIENE") {
    doctorMinutes = appointment.doctorExamMinutes;
  } else {
    doctorMinutes = appointment.scheduledMinutes;
  }
  const doctorHours = new Decimal(doctorMinutes.toString()).div(60);

  // Labor costs - use Decimal directly, no Number conversion
  const doctorCost = doctorHours.times(costData.laborRates.doctor);
  const scheduledHours = new Decimal(appointment.scheduledMinutes.toString()).div(60);
  const assistantCount = new Decimal(appointment.assistantCount.toString());
  const assistantCost = scheduledHours.times(assistantCount).times(costData.laborRates.assistant);
  const hygienistCost = appointment.appointmentType === "HYGIENE"
    ? scheduledHours.times(costData.laborRates.hygienist)
    : new Decimal(0);

  // Supplies and labs - multiply quantities as Decimal
  const supplies = costData.procedures.reduce(
    (acc, p) => acc.plus(p.supplyCost.times(new Decimal(p.quantity.toString()))),
    new Decimal(0),
  );
  const labs = costData.procedures.reduce(
    (acc, p) => acc.plus(p.labCost.times(new Decimal(p.quantity.toString()))),
    new Decimal(0),
  );

  // Overhead
  const durationHours = scheduledHours;
  const overhead = durationHours.times(costData.overheadPerHour);

  // Total cost
  const cost = doctorCost.plus(assistantCost).plus(hygienistCost).plus(supplies).plus(labs).plus(overhead);

  const profit = revenue.minus(cost);
  const margin = revenue.isZero() ? null : profit.dividedBy(revenue).times(100);

  const warnings: string[] = [];
  costData.procedures.forEach((p, i) => {
    if (p.supplyCost.isZero() && p.labCost.isZero()) {
      warnings.push(`Procedure ${i + 1} has missing cost data`);
    }
  });

  return {
    revenue,
    cost,
    profit,
    margin,
    detailedCosts: {
      doctor: doctorCost,
      assistant: assistantCost,
      hygienist: hygienistCost,
      supplies,
      labs,
      overhead,
    },
    warnings,
  };
}
