"use server";
import { prisma } from "@/lib/db";
import { getSessionPractice, requireAdminOrOwner } from "@/lib/tenant";
import { procedureCostSchema } from "@/lib/validation";
import { revalidatePath } from "next/cache";

export async function updateProcedureCost(procedureId: string, data: any) {
  await requireAdminOrOwner();

  const practiceId = await getSessionPractice();
  const parsed = procedureCostSchema.safeParse(data);
  if (!parsed.success) throw new Error("Invalid data");

  const { supplyCost, labCost, effectiveFrom, effectiveTo } = parsed.data;

  // Validate procedure belongs to practice
  const proc = await prisma.procedure.findFirst({ where: { id: procedureId, practiceId } });
  if (!proc) throw new Error("Procedure not found in this practice");

  await prisma.procedureCost.create({
    data: {
      practiceId,
      procedureId,
      supplyCost,
      labCost,
      effectiveFrom: new Date(effectiveFrom),
      effectiveTo: effectiveTo ? new Date(effectiveTo) : null,
    },
  });

  revalidatePath("/app/procedures");
  revalidatePath("/app/costs");
  return { success: true };
}
