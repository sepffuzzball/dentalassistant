import { describe, it, expect } from "vitest";
import { appointmentSchema, procedureCostSchema } from "../src/lib/validation";

describe("Validation", () => {
  it("should normalize appointment form browser payload", () => {
    // Simulate browser payload strings
    const input = {
      date: "2026-07-26T10:00", // datetime-local string
      label: "Test",
      appointmentType: "DOCTOR",
      status: "SCHEDULED",
      providerId: "a1b2c3d4-e5f6-7890-1234-567890abcdef", // UUID string
      insurancePlanId: "", // blank -> undefined
      scheduledMinutes: "30", // numeric string
      doctorExamMinutes: "0",
      assistantCount: "0",
      expectedRevenue: "200",
      procedureIds: ["a1b2c3d4-e5f6-7890-1234-567890abcdef"], // Single UUID
    };
    const parsed = appointmentSchema.safeParse(input);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.date).toBeInstanceOf(Date);
    expect(parsed.data?.insurancePlanId).toBeUndefined();
    expect(parsed.data?.scheduledMinutes).toBe(30);
    expect(parsed.data?.expectedRevenue).toBe(200);
  });

  it("should normalize blank effectiveTo to undefined", () => {
    const input = {
      procedureId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      supplyCost: "10",
      labCost: "5",
      effectiveFrom: "2026-07-26T10:00",
      effectiveTo: "", // blank -> undefined
    };
    const parsed = procedureCostSchema.safeParse(input);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.effectiveTo).toBeUndefined();
  });

  it("should reject effectiveTo before effectiveFrom", () => {
    const input = {
      procedureId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      supplyCost: "10",
      labCost: "5",
      effectiveFrom: "2026-07-30T10:00",
      effectiveTo: "2026-07-26T10:00", // before start
    };
    const parsed = procedureCostSchema.safeParse(input);
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toContain("Effective end must be after start");
  });

  it("should reject duplicate procedure IDs", () => {
    const input = {
      date: "2026-07-26T10:00",
      label: "Test",
      appointmentType: "DOCTOR",
      status: "SCHEDULED",
      providerId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      scheduledMinutes: "30",
      doctorExamMinutes: "0",
      assistantCount: "0",
      expectedRevenue: "200",
      procedureIds: [
        "a1b2c3d4-e5f6-7890-1234-567890abcdef",
        "a1b2c3d4-e5f6-7890-1234-567890abcdef", // duplicate
      ],
    };
    const parsed = appointmentSchema.safeParse(input);
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toContain("Duplicate procedure IDs");
  });

  it("should reject required blank date", () => {
    const input = {
      date: "", // blank
      label: "Test",
      appointmentType: "DOCTOR",
      status: "SCHEDULED",
      providerId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      scheduledMinutes: "30",
      doctorExamMinutes: "0",
      assistantCount: "0",
      expectedRevenue: "200",
      procedureIds: ["a1b2c3d4-e5f6-7890-1234-567890abcdef"],
    };
    const parsed = appointmentSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });

  it("should reject invalid date string", () => {
    const input = {
      date: "not-a-date", // invalid
      label: "Test",
      appointmentType: "DOCTOR",
      status: "SCHEDULED",
      providerId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      scheduledMinutes: "30",
      doctorExamMinutes: "0",
      assistantCount: "0",
      expectedRevenue: "200",
      procedureIds: ["a1b2c3d4-e5f6-7890-1234-567890abcdef"],
    };
    const parsed = appointmentSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });

  it("should reject blank required number (scheduledMinutes)", () => {
    const input = {
      date: "2026-07-26T10:00",
      label: "Test",
      appointmentType: "DOCTOR",
      status: "SCHEDULED",
      providerId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      scheduledMinutes: "", // blank
      doctorExamMinutes: "0",
      assistantCount: "0",
      expectedRevenue: "200",
      procedureIds: ["a1b2c3d4-e5f6-7890-1234-567890abcdef"],
    };
    const parsed = appointmentSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });

  it("should reject nonnumeric number (scheduledMinutes)", () => {
    const input = {
      date: "2026-07-26T10:00",
      label: "Test",
      appointmentType: "DOCTOR",
      status: "SCHEDULED",
      providerId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      scheduledMinutes: "abc", // nonnumeric
      doctorExamMinutes: "0",
      assistantCount: "0",
      expectedRevenue: "200",
      procedureIds: ["a1b2c3d4-e5f6-7890-1234-567890abcdef"],
    };
    const parsed = appointmentSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });

  it("should reject invalid appointment date 2026-02-30T10:00", () => {
    const input = {
      date: "2026-02-30T10:00", // invalid Feb 30
      label: "Test",
      appointmentType: "DOCTOR",
      status: "SCHEDULED",
      providerId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      scheduledMinutes: "30",
      doctorExamMinutes: "0",
      assistantCount: "0",
      expectedRevenue: "200",
      procedureIds: ["a1b2c3d4-e5f6-7890-1234-567890abcdef"],
    };
    const parsed = appointmentSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });

  it("should reject invalid procedure optional date 2026-02-30T10:00", () => {
    const input = {
      procedureId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      supplyCost: "10",
      labCost: "5",
      effectiveFrom: "2026-02-28T10:00", // valid
      effectiveTo: "2026-02-30T10:00", // invalid Feb 30
    };
    const parsed = procedureCostSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });
});
