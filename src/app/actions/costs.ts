"use server";
import { prisma } from "@/lib/db";
import { getSessionPractice, requireAdminOrOwner } from "@/lib/tenant";
import { procedureCostSchema, laborRateSchema, overheadSchema } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import Decimal from "decimal.js";

async function closeOverlappingInterval(
  tx: any,
  model: any,
  key: { practiceId: string; [key: string]: string },
  effectiveFrom: Date,
  effectiveTo: Date | null | undefined,
): Promise<void> {
  // Find current open interval with same key
  const current = await tx[model].findFirst({
    where: { ...key, effectiveTo: null },
    orderBy: { effectiveFrom: "desc" },
  });
  if (current) {
    if (current.effectiveFrom < effectiveFrom) {
      // Close by setting effectiveTo to one ms before new effectiveFrom
      const closeDate = new Date(effectiveFrom.getTime() - 1);
      await tx[model].update({
        where: { id: current.id },
        data: { effectiveTo: closeDate },
      });
    } else {
      // Overlap: return a field error
      throw new Error("Overlapping effective interval");
    }
  }
  // Also check if any non-null effectiveTo interval overlaps
  const overlapping = await tx[model].findFirst({
    where: {
      ...key,
      effectiveTo: { gte: effectiveFrom },
      effectiveFrom: { lte: effectiveTo ?? effectiveFrom },
    },
    orderBy: { effectiveFrom: "desc" },
  });
  if (overlapping && overlapping.id !== current?.id) {
    throw new Error("Overlapping effective interval with existing row");
  }
}

export async function createProcedureCost(data: any) {
  await requireAdminOrOwner();

  const practiceId = await getSessionPractice();
  const parsed = procedureCostSchema.safeParse(data);
  if (!parsed.success) throw new Error("Invalid data");

  const { procedureId, supplyCost, labCost, effectiveFrom, effectiveTo } = parsed.data;

  // Tenant-query Procedure by composite key
  const procedure = await prisma.procedure.findUnique({
    where: { practiceId, id: procedureId },
  });
  if (!procedure) {
    return { success: false, error: "procedureId field error" };
  }

  await prisma.$transaction(async (tx) => {
    await closeOverlappingInterval(tx, "procedureCost", { practiceId, procedureId }, effectiveFrom, effectiveTo);
    await tx.procedureCost.create({
      data: {
        practiceId,
        procedureId,
        supplyCost: new Decimal(supplyCost),
        labCost: new Decimal(labCost),
        effectiveFrom,
        effectiveTo,
      },
    });
  });

  revalidatePath("/app/costs");
  return { success: true };
}

export async function createLaborRate(data: any) {
  await requireAdminOrOwner();

  const practiceId = await getSessionPractice();
  const parsed = laborRateSchema.safeParse(data);
  if (!parsed.success) throw new Error("Invalid data");

  const { role, hourlyRate, effectiveFrom, effectiveTo } = parsed.data;

  await prisma.$transaction(async (tx) => {
    await closeOverlappingInterval(tx, "laborRate", { practiceId, role }, effectiveFrom, effectiveTo);
    await tx.laborRate.create({
      data: {
        practiceId,
        role,
        hourlyRate: new Decimal(hourlyRate),
        effectiveFrom,
        effectiveTo,
      },
    });
  });

  revalidatePath("/app/costs");
  return { success: true };
}

export async function createOverheadExpense(data: any) {
  await requireAdminOrOwner();

  const practiceId = await getSessionPractice();
  const parsed = overheadSchema.safeParse(data);
  if (!parsed.success) throw new Error("Invalid data");

  const { category, monthlyAmount, effectiveFrom, effectiveTo } = parsed.data;

  await prisma.$transaction(async (tx) => {
    await closeOverlappingInterval(tx, "overheadExpense", { practiceId, category }, effectiveFrom, effectiveTo);
    await tx.overheadExpense.create({
      data: {
        practiceId,
        category,
        monthlyAmount: new Decimal(monthlyAmount),
        effectiveFrom,
        effectiveTo,
      },
    });
  });

  revalidatePath("/app/costs");
  return { success: true };
}
