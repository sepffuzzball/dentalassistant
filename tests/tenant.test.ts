import { describe, it, expect, vi } from "vitest";
import { createAppointment } from "../src/app/actions/appointments";

vi.mock("@/lib/db", () => ({
  prisma: {
    provider: { findFirst: vi.fn() },
    insurancePlan: { findFirst: vi.fn() },
    procedure: { findMany: vi.fn() },
    appointment: { create: vi.fn() },
    appointmentProcedure: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/tenant", () => ({
  getSessionPractice: vi.fn().mockResolvedValue("mock-practice-id"),
  requireAdminOrOwner: vi.fn().mockResolvedValue(undefined),
}));

const validUUID = "11111111-1111-1111-1111-111111111111";

describe("Tenant", () => {
  it("should reject a provider not in the practice", async () => {
    const { prisma } = await import("@/lib/db");
    (prisma.provider.findFirst as any).mockResolvedValue(null);
    (prisma.procedure.findMany as any).mockResolvedValue([{ id: validUUID }]);
    const promise = createAppointment({
      date: "2026-07-26T10:00",
      label: "Test",
      appointmentType: "DOCTOR",
      status: "COMPLETED",
      providerId: validUUID,
      insurancePlanId: null,
      scheduledMinutes: 30,
      doctorExamMinutes: 0,
      assistantCount: 0,
      expectedRevenue: 200,
      procedureIds: [validUUID],
    });
    await expect(promise).rejects.toThrow("Provider not found");
  });

  it("should reject an insurance plan not in the practice", async () => {
    const { prisma } = await import("@/lib/db");
    (prisma.provider.findFirst as any).mockResolvedValue({ id: validUUID });
    (prisma.insurancePlan.findFirst as any).mockResolvedValue(null);
    (prisma.procedure.findMany as any).mockResolvedValue([{ id: validUUID }]);
    const promise = createAppointment({
      date: "2026-07-26T10:00",
      label: "Test",
      appointmentType: "DOCTOR",
      status: "COMPLETED",
      providerId: validUUID,
      insurancePlanId: validUUID,
      scheduledMinutes: 30,
      doctorExamMinutes: 0,
      assistantCount: 0,
      expectedRevenue: 200,
      procedureIds: [validUUID],
    });
    await expect(promise).rejects.toThrow("Insurance plan not found");
  });

  it("should reject procedures not in the practice", async () => {
    const { prisma } = await import("@/lib/db");
    (prisma.provider.findFirst as any).mockResolvedValue({ id: validUUID });
    (prisma.insurancePlan.findFirst as any).mockResolvedValue({ id: validUUID });
    (prisma.procedure.findMany as any).mockResolvedValue([]);
    const promise = createAppointment({
      date: "2026-07-26T10:00",
      label: "Test",
      appointmentType: "DOCTOR",
      status: "COMPLETED",
      providerId: validUUID,
      insurancePlanId: validUUID,
      scheduledMinutes: 30,
      doctorExamMinutes: 0,
      assistantCount: 0,
      expectedRevenue: 200,
      procedureIds: [validUUID],
    });
    await expect(promise).rejects.toThrow("Some procedures not found");
  });

  it("should confirm composite relation pairs are present in schema", async () => {
    // Read schema source lines to confirm composite FKs
    const fs = await import("fs");
    const schemaSrc = fs.readFileSync(process.cwd() + "/prisma/schema.prisma", "utf8");
    expect(schemaSrc).toContain("ProcedureCostOnProcedure");
    expect(schemaSrc).toContain("AppointmentToProvider");
    expect(schemaSrc).toContain("AppointmentToInsurancePlan");
    expect(schemaSrc).toContain("AppointmentOnAppointmentProcedure");
    expect(schemaSrc).toContain("ProcedureOnAppointmentProcedure");
  });
});
