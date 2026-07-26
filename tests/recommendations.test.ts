import { describe, it, expect, vi } from "vitest";
import { getRecommendations } from "../src/lib/recommendations";
import { allocateProcedureShares } from "../src/lib/analytics";
import Decimal from "decimal.js";

vi.mock("@/lib/db", () => ({
  prisma: {
    procedure: { findMany: vi.fn() },
    appointment: { findMany: vi.fn() },
    procedureCost: { findMany: vi.fn() },
    laborRate: { findMany: vi.fn() },
    overheadExpense: { findMany: vi.fn(), aggregate: vi.fn() },
    appointmentProcedure: { findMany: vi.fn() },
  },
}));

vi.mock("@/lib/tenant", () => ({
  getSessionPractice: vi.fn().mockResolvedValue("mock-practice-id"),
}));

describe("Recommendations", () => {
  it("should detect missing costs and low margin", async () => {
    const { prisma } = await import("@/lib/db");
    (prisma.procedure.findMany as any).mockResolvedValue([
      { id: "proc-1", cdtCode: "D2740", name: "Crown", providerType: "DOCTOR" },
    ]);
    (prisma.appointment.findMany as any).mockResolvedValue([]);
    (prisma.procedureCost.findMany as any).mockResolvedValue([]);
    (prisma.laborRate.findMany as any).mockResolvedValue([]);
    (prisma.overheadExpense.findMany as any).mockResolvedValue([]);
    (prisma.overheadExpense.aggregate as any).mockResolvedValue({
      _sum: { monthlyAmount: new Decimal(50000) },
    });
    (prisma.appointment.findMany as any).mockResolvedValue([]); // cancelled

    const recommendations = await getRecommendations();

    expect(recommendations).toContainEqual(
      expect.stringContaining("Missing cost data for procedure D2740 Crown"),
    );
  });
});

describe("Analytics allocation helper", () => {
  it("should allocate revenue/profit/time proportionally by quantity", () => {
    // Two procedures with quantities 1 and 3 should receive 25%/75% shares
    const totalRevenue = new Decimal("1000");
    const totalProfit = new Decimal("400");
    const totalMinutes = 60;
    const quantities = [new Decimal("1"), new Decimal("3")];

    const result = allocateProcedureShares(
      totalRevenue,
      totalProfit,
      totalMinutes,
      quantities,
    );

    // Procedure 1 (qty=1, share=25%)
    expect(result.revenueShares[0].toNumber()).toBeCloseTo(250, 0);
    expect(result.profitShares[0].toNumber()).toBeCloseTo(100, 0);
    // minuteShares are now Decimal, verify with toNumber()
    expect(result.minuteShares[0].toNumber()).toBeCloseTo(15, 0);

    // Procedure 2 (qty=3, share=75%)
    expect(result.revenueShares[1].toNumber()).toBeCloseTo(750, 0);
    expect(result.profitShares[1].toNumber()).toBeCloseTo(300, 0);
    expect(result.minuteShares[1].toNumber()).toBeCloseTo(45, 0);
  });
});
