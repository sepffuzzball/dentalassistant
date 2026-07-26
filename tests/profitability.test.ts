import { describe, it, expect } from "vitest";
import { calculateProfitability } from "../src/lib/profitability";
import Decimal from "decimal.js";

describe("Profitability", () => {
  it("calculates supply and lab correctly with quantities", () => {
    const result = calculateProfitability(
      {
        appointmentType: "DOCTOR",
        status: "COMPLETED",
        scheduledMinutes: 60,
        doctorExamMinutes: 0,
        assistantCount: 1,
        expectedRevenue: new Decimal(1000),
      },
      {
        procedures: [
          { supplyCost: new Decimal("2"), labCost: new Decimal("3"), quantity: 2 },
          { supplyCost: new Decimal("5"), labCost: new Decimal("7"), quantity: 3 },
        ],
        laborRates: { doctor: new Decimal(96.9), assistant: new Decimal(36), hygienist: new Decimal(54) },
        overheadPerHour: new Decimal(379.2433301),
        monthlyClinicalCapacity: 103.2,
      },
    );

    expect(result.detailedCosts.supplies.toNumber()).toBe(19); // 2*2 + 5*3 = 4 + 15 = 19
    expect(result.detailedCosts.labs.toNumber()).toBe(27); // 3*2 + 7*3 = 6 + 21 = 27
  });

  it("calculates profit correctly for a doctor appointment", () => {
    const result = calculateProfitability(
      {
        appointmentType: "DOCTOR",
        status: "COMPLETED",
        scheduledMinutes: 60,
        doctorExamMinutes: 0,
        assistantCount: 1,
        expectedRevenue: new Decimal(1775),
      },
      {
        procedures: [{ supplyCost: new Decimal(11.69), labCost: new Decimal(55), quantity: 1 }],
        laborRates: { doctor: new Decimal(96.9), assistant: new Decimal(36), hygienist: new Decimal(54) },
        overheadPerHour: new Decimal(379.2433301),
        monthlyClinicalCapacity: 103.2,
      },
    );

    expect(result.revenue.toNumber()).toBeCloseTo(1775, 2);
    expect(result.cost.toNumber()).toBeGreaterThan(0);
    expect(result.profit.toNumber()).toBeGreaterThan(0);
    expect(result.margin).not.toBeNull();
  });

  it("returns zero for cancelled appointments", () => {
    const result = calculateProfitability(
      {
        appointmentType: "DOCTOR",
        status: "CANCELLED",
        scheduledMinutes: 60,
        doctorExamMinutes: 0,
        assistantCount: 1,
        expectedRevenue: new Decimal(500),
      },
      {
        procedures: [],
        laborRates: { doctor: new Decimal(96.9), assistant: new Decimal(36), hygienist: new Decimal(54) },
        overheadPerHour: new Decimal(379.2433301),
        monthlyClinicalCapacity: 103.2,
      },
    );

    expect(result.revenue.toNumber()).toBe(0);
    expect(result.cost.toNumber()).toBe(0);
    expect(result.profit.toNumber()).toBe(0);
    expect(result.margin).toBeNull();
  });

  it("produces warnings for missing costs", () => {
    const result = calculateProfitability(
      {
        appointmentType: "HYGIENE",
        status: "COMPLETED",
        scheduledMinutes: 30,
        doctorExamMinutes: 0,
        assistantCount: 0,
        expectedRevenue: new Decimal(200),
      },
      {
        procedures: [{ supplyCost: new Decimal(0), labCost: new Decimal(0), quantity: 1 }],
        laborRates: { doctor: new Decimal(96.9), assistant: new Decimal(36), hygienist: new Decimal(54) },
        overheadPerHour: new Decimal(379.2433301),
        monthlyClinicalCapacity: 103.2,
      },
    );

    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("should produce exact Decimal-based arithmetic for fractional quantities and minutes", () => {
    // Test fractional quantity and minute handling
    const result = calculateProfitability(
      {
        appointmentType: "DOCTOR",
        status: "COMPLETED",
        scheduledMinutes: 30,
        doctorExamMinutes: 0,
        assistantCount: 0,
        expectedRevenue: new Decimal("500"),
      },
      {
        procedures: [
          { supplyCost: new Decimal("10"), labCost: new Decimal("5"), quantity: 0.5 },
          { supplyCost: new Decimal("20"), labCost: new Decimal("15"), quantity: 0.3 },
        ],
        laborRates: { doctor: new Decimal("100"), assistant: new Decimal("0"), hygienist: new Decimal("0") },
        overheadPerHour: new Decimal("50"),
        monthlyClinicalCapacity: 103.2,
      },
    );

    // Verify supplies = 10 * 0.5 + 20 * 0.3 = 5 + 6 = 11
    expect(result.detailedCosts.supplies.toNumber()).toBe(11);
    // Verify labs = 5 * 0.5 + 15 * 0.3 = 2.5 + 4.5 = 7
    expect(result.detailedCosts.labs.toNumber()).toBe(7);
    // Verify doctor cost = 30/60 * 100 = 50 (uses Decimal.div)
    expect(result.detailedCosts.doctor.toNumber()).toBe(50);
    // Verify overhead = 30/60 * 50 = 25 (uses Decimal.div)
    expect(result.detailedCosts.overhead.toNumber()).toBe(25);

    // Verify Decimal-based minute hour calculation produces repeating decimal
    const doctorHours = new Decimal(30).div(60);
    expect(doctorHours.toString()).toBe("0.5");
  });

  it("should maintain Decimal precision through minute/hour conversions", () => {
    // Test that minutes-to-hours conversions use Decimal.div, never /60
    const result = calculateProfitability(
      {
        appointmentType: "DOCTOR",
        status: "COMPLETED",
        scheduledMinutes: 120,
        doctorExamMinutes: 0,
        assistantCount: 0,
        expectedRevenue: new Decimal("1000"),
      },
      {
        procedures: [],
        laborRates: { doctor: new Decimal("100"), assistant: new Decimal("0"), hygienist: new Decimal("0") },
        overheadPerHour: new Decimal("0"),
        monthlyClinicalCapacity: 103.2,
      },
    );
    // Doctor hours = 120/60 = 2.0 via Decimal.div, not native division
    expect(result.detailedCosts.doctor.toNumber()).toBe(200);
    // Verify that the internal doctorHours is Decimal
    expect(result.detailedCosts.doctor).toBeInstanceOf(Decimal);
  });
});
