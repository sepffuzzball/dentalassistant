"use server";
import { prisma } from "@/lib/db";
import { getSessionPractice, requireAdminOrOwner } from "@/lib/tenant";
import { appointmentSchema } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import Decimal from "decimal.js";

export async function createAppointment(data: any) {
  await requireAdminOrOwner();

  const practiceId = await getSessionPractice();
  const parsed = appointmentSchema.safeParse(data);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((i: any) => i.message).join(", ");
    throw new Error(`Invalid: ${errors}`);
  }

  const { date, label, appointmentType, status, providerId, insurancePlanId, scheduledMinutes, doctorExamMinutes, assistantCount, expectedRevenue, procedureIds } = parsed.data;

  // Deduplicate procedure IDs
  const uniqueProcIds = [...new Set(procedureIds)];

  // Tenant-query provider
  const provider = await prisma.provider.findFirst({
    where: { id: providerId, practiceId },
  });
  if (!provider) throw new Error("Provider not found in this practice");

  // Tenant-query optional insurance plan
  if (insurancePlanId) {
    const plan = await prisma.insurancePlan.findFirst({
      where: { id: insurancePlanId, practiceId },
    });
    if (!plan) throw new Error("Insurance plan not found in this practice");
  }

  // Tenant-query all procedures
  const foundProcs = await prisma.procedure.findMany({
    where: { id: { in: uniqueProcIds }, practiceId },
  });
  if (foundProcs.length !== uniqueProcIds.length) throw new Error("Some procedures not found in this practice");

  // Atomic transaction: create appointment with nested procedures
  await prisma.$transaction(async (tx) => {
    const appointment = await tx.appointment.create({
      data: {
        practiceId,
        date,
        label,
        appointmentType,
        status,
        providerId,
        insurancePlanId,
        scheduledMinutes,
        doctorExamMinutes,
        assistantCount,
        expectedRevenue: new Decimal(expectedRevenue),
      },
    });

    // Create AppointmentProcedure with practiceId and quantity 1
    for (const procId of uniqueProcIds) {
      await tx.appointmentProcedure.create({
        data: {
          appointmentId: appointment.id,
          procedureId: procId,
          quantity: 1,
          practiceId,
        },
      });
    }
  });

  revalidatePath("/app/appointments");
  return { success: true };
}
