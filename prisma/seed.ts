import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import Decimal from "decimal.js";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  // Create demo practice
  const practice = await prisma.practice.create({
    data: {
      name: "Demo Practice",
    },
  });

  // Create demo owner user
  const passwordHash = await bcrypt.hash("DemoPassword123!", 10);
  await prisma.user.create({
    data: {
      practiceId: practice.id,
      name: "Demo Owner",
      email: "demo@dentalassistant.local",
      passwordHash,
      role: "OWNER",
    },
  });

  // Create providers
  const drCabrera = await prisma.provider.create({
    data: {
      practiceId: practice.id,
      name: "Dr. Avery Morgan",
      providerType: "DOCTOR",
    },
  });
  const drParchment = await prisma.provider.create({
    data: {
      practiceId: practice.id,
      name: "Dr. Jordan Rivera",
      providerType: "DOCTOR",
    },
  });
  const paola = await prisma.provider.create({
    data: {
      practiceId: practice.id,
      name: "Taylor Lee",
      providerType: "HYGIENIST",
    },
  });

  // Create insurance plans
  const cigna = await prisma.insurancePlan.create({
    data: {
      practiceId: practice.id,
      name: "Cigna",
    },
  });
  const delta = await prisma.insurancePlan.create({
    data: {
      practiceId: practice.id,
      name: "Delta",
    },
  });
  const aetna = await prisma.insurancePlan.create({
    data: {
      practiceId: practice.id,
      name: "Aetna",
    },
  });
  const ffs = await prisma.insurancePlan.create({
    data: {
      practiceId: practice.id,
      name: "FFS",
    },
  });

  // Create procedures from workbook
  const procedureData = [
    { cdtCode: "D1110", name: "Prophylaxis", providerType: "HYGIENIST" as const },
    { cdtCode: "D1120", name: "Prophylaxis, Child", providerType: "HYGIENIST" as const },
    { cdtCode: "D4342", name: "SRP 3 Teeth", providerType: "HYGIENIST" as const },
    { cdtCode: "D4341", name: "SRP 4+ Teeth", providerType: "HYGIENIST" as const },
    { cdtCode: "D4910", name: "Periodontal Maintenance", providerType: "HYGIENIST" as const },
    { cdtCode: "D4346", name: "Gingival Scaling Inflammation", providerType: "HYGIENIST" as const },
    { cdtCode: "D1206", name: "Topical Fluoride Varnish", providerType: "HYGIENIST" as const },
    { cdtCode: "D0120", name: "Periodic Exam", providerType: "HYGIENIST" as const },
    { cdtCode: "D0150", name: "Comprehensive Exam", providerType: "HYGIENIST" as const },
    { cdtCode: "D0180", name: "Comprehensive Periodontal Eval", providerType: "HYGIENIST" as const },
    { cdtCode: "D0210", name: "Intraoral Complete Series", providerType: "HYGIENIST" as const },
    { cdtCode: "D0330", name: "Panoramic Radiographic", providerType: "HYGIENIST" as const },
    { cdtCode: "D0272", name: "Bitewings, 2 images", providerType: "HYGIENIST" as const },
    { cdtCode: "D0274", name: "Bitewings, 4 images", providerType: "HYGIENIST" as const },
    { cdtCode: "D4921", name: "Gingival Irrigation", providerType: "HYGIENIST" as const },
    { cdtCode: "D2391", name: "1 surface composite", providerType: "DOCTOR" as const },
    { cdtCode: "D2392", name: "2 surface composite", providerType: "DOCTOR" as const },
    { cdtCode: "D2740", name: "Crown", providerType: "DOCTOR" as const },
    { cdtCode: "D2950", name: "Core Buildup", providerType: "DOCTOR" as const },
    { cdtCode: "D7210", name: "Surgical Extraction", providerType: "DOCTOR" as const },
    { cdtCode: "D7953", name: "Ridge preservation (bone graft)", providerType: "DOCTOR" as const },
    { cdtCode: "D6010", name: "Surgical Placement Implant", providerType: "DOCTOR" as const },
    { cdtCode: "D9999", name: "Botox", providerType: "DOCTOR" as const },
  ];
  const procedures: Record<string, any> = {};
  for (const proc of procedureData) {
    const p = await prisma.procedure.create({
      data: {
        practiceId: practice.id,
        ...proc,
      },
    });
    procedures[proc.cdtCode] = p;
  }

  // Create procedure costs matching workbook
  const costMap: Record<string, { supply: number; lab: number }> = {
    D1110: { supply: 2.04, lab: 0 },
    D1120: { supply: 2.04, lab: 0 },
    D4342: { supply: 4.13, lab: 0 },
    D4341: { supply: 4.13, lab: 0 },
    D4910: { supply: 1.13, lab: 0 },
    D4346: { supply: 1.13, lab: 0 },
    D1206: { supply: 0.20, lab: 0 },
    D0120: { supply: 0.10, lab: 0 },
    D0150: { supply: 0.10, lab: 0 },
    D0180: { supply: 0.10, lab: 0 },
    D0210: { supply: 0.02, lab: 0 },
    D0330: { supply: 0.00, lab: 0 },
    D0272: { supply: 0.01, lab: 0 },
    D0274: { supply: 0.01, lab: 0 },
    D4921: { supply: 0.25, lab: 0 },
    D2391: { supply: 6.08, lab: 0 },
    D2392: { supply: 6.08, lab: 0 },
    D2740: { supply: 11.69, lab: 55.0 },
    D2950: { supply: 0.00, lab: 0 },
    D7210: { supply: 18.14, lab: 0 },
    D7953: { supply: 23.91, lab: 0 },
    D6010: { supply: 274.0, lab: 564.0 },
    D9999: { supply: 1.20, lab: 0 },
  };
  for (const [cdt, costs] of Object.entries(costMap)) {
    await prisma.procedureCost.create({
      data: {
        practiceId: practice.id,
        procedureId: procedures[cdt].id,
        supplyCost: new Decimal(costs.supply),
        labCost: new Decimal(costs.lab),
        effectiveFrom: new Date("2024-01-01"),
      },
    });
  }

  // Create labor rates from workbook
  await prisma.laborRate.create({
    data: {
      practiceId: practice.id,
      role: "DOCTOR",
      hourlyRate: new Decimal(96.90),
      effectiveFrom: new Date("2024-01-01"),
    },
  });
  await prisma.laborRate.create({
    data: {
      practiceId: practice.id,
      role: "ASSISTANT",
      hourlyRate: new Decimal(36.00),
      effectiveFrom: new Date("2024-01-01"),
    },
  });
  await prisma.laborRate.create({
    data: {
      practiceId: practice.id,
      role: "HYGIENIST",
      hourlyRate: new Decimal(54.00),
      effectiveFrom: new Date("2024-01-01"),
    },
  });

  // Create overhead expenses from workbook
  const overheadCategories = [
    { category: "Front Office/Admin Payroll", amount: 20720.37333 },
    { category: "Marketing", amount: 1000.0 },
    { category: "Facilities & Utilities", amount: 6250.888333 },
    { category: "Admin/IT/G&A", amount: 11166.65 },
  ];
  for (const oc of overheadCategories) {
    await prisma.overheadExpense.create({
      data: {
        practiceId: practice.id,
        category: oc.category,
        monthlyAmount: new Decimal(oc.amount),
        effectiveFrom: new Date("2024-01-01"),
      },
    });
  }

  // Create synthetic appointments from workbook
  // Use a date relative to current month (first of current month)
  const now = new Date();
  const appointmentDate = new Date(now.getFullYear(), now.getMonth(), 1);

  const appointmentData = [
    {
      label: "Rock",
      provider: "Dr. Avery Morgan",
      appointmentType: "DOCTOR" as const,
      insurancePlan: "Cigna",
      cdtCodes: "D2740,D2950",
      scheduledMinutes: 60,
      doctorExamMinutes: 0,
      assistantCount: 1,
      expectedRevenue: 1775.0,
    },
    {
      label: "Sand",
      provider: "Dr. Avery Morgan",
      appointmentType: "DOCTOR" as const,
      insurancePlan: "Delta",
      cdtCodes: "D2392",
      scheduledMinutes: 10,
      doctorExamMinutes: 0,
      assistantCount: 1,
      expectedRevenue: 100.0,
    },
    {
      label: "Rock",
      provider: "Dr. Avery Morgan",
      appointmentType: "DOCTOR" as const,
      insurancePlan: "Aetna",
      cdtCodes: "D7210,D7953",
      scheduledMinutes: 40,
      doctorExamMinutes: 0,
      assistantCount: 1,
      expectedRevenue: 657.0,
    },
    {
      label: "Rock",
      provider: "Dr. Avery Morgan",
      appointmentType: "DOCTOR" as const,
      insurancePlan: "FFS",
      cdtCodes: "D2740,D2950",
      scheduledMinutes: 70,
      doctorExamMinutes: 0,
      assistantCount: 1,
      expectedRevenue: 1300.0,
    },
    {
      label: "SRP",
      provider: "Taylor Lee",
      appointmentType: "HYGIENE" as const,
      insurancePlan: "Delta",
      cdtCodes: "D4341",
      scheduledMinutes: 70,
      doctorExamMinutes: 0,
      assistantCount: 0,
      expectedRevenue: 327.0,
    },
    {
      label: "SRP",
      provider: "Taylor Lee",
      appointmentType: "HYGIENE" as const,
      insurancePlan: "FFS",
      cdtCodes: "D1110,D0120",
      scheduledMinutes: 50,
      doctorExamMinutes: 10,
      assistantCount: 0,
      expectedRevenue: 175.0,
    },
    {
      label: "Rock",
      provider: "Dr. Avery Morgan",
      appointmentType: "DOCTOR" as const,
      insurancePlan: "Delta",
      cdtCodes: "D6010",
      scheduledMinutes: 120,
      doctorExamMinutes: 0,
      assistantCount: 1,
      expectedRevenue: 1100.0,
    },
    {
      label: "Hygiene",
      provider: "Taylor Lee",
      appointmentType: "HYGIENE" as const,
      insurancePlan: "FFS",
      cdtCodes: "D1110,D1206,D4910",
      scheduledMinutes: 50,
      doctorExamMinutes: 10,
      assistantCount: 0,
      expectedRevenue: 272.0,
    },
    {
      label: "Comp Exam",
      provider: "Taylor Lee",
      appointmentType: "HYGIENE" as const,
      insurancePlan: "FFS",
      cdtCodes: "D0150,D1110,D1206,D0330,D0210",
      scheduledMinutes: 90,
      doctorExamMinutes: 10,
      assistantCount: 0,
      expectedRevenue: 268.0,
    },
    {
      label: "Hygiene",
      provider: "Taylor Lee",
      appointmentType: "HYGIENE" as const,
      insurancePlan: "Delta",
      cdtCodes: "D0120",
      scheduledMinutes: 50,
      doctorExamMinutes: 10,
      assistantCount: 0,
      expectedRevenue: 180.0,
    },
    {
      label: "Sand",
      provider: "Dr. Jordan Rivera",
      appointmentType: "DOCTOR" as const,
      insurancePlan: "FFS",
      cdtCodes: "D9999",
      scheduledMinutes: 30,
      doctorExamMinutes: 0,
      assistantCount: 1,
      expectedRevenue: 500.0,
    },
  ];

  const providersByName: Record<string, any> = {
    "Dr. Avery Morgan": drCabrera,
    "Dr. Jordan Rivera": drParchment,
    "Taylor Lee": paola,
  };
  const insuranceByName: Record<string, any> = {
    "Cigna": cigna,
    "Delta": delta,
    "Aetna": aetna,
    "FFS": ffs,
  };

  for (const apt of appointmentData) {
    const provider = providersByName[apt.provider];
    const insurance = insuranceByName[apt.insurancePlan];

    const appointment = await prisma.appointment.create({
      data: {
        practiceId: practice.id,
        date: appointmentDate,
        label: apt.label,
        appointmentType: apt.appointmentType,
        status: "COMPLETED",
        providerId: provider.id,
        insurancePlanId: insurance?.id ?? null,
        scheduledMinutes: apt.scheduledMinutes,
        doctorExamMinutes: apt.doctorExamMinutes,
        assistantCount: apt.assistantCount,
        expectedRevenue: new Decimal(apt.expectedRevenue),
      },
    });

    // Create appointment procedures based on CDT codes
    const cdtCodes = apt.cdtCodes.split(",").map((c) => c.trim());
    for (const cdt of cdtCodes) {
      const proc = procedures[cdt];
      if (proc) {
        await prisma.appointmentProcedure.create({
          data: {
            appointmentId: appointment.id,
            procedureId: proc.id,
            quantity: 1,
            practiceId: practice.id,
          },
        });
      }
    }
  }

  // Create demo subscription (inactive)
  await prisma.subscription.create({
    data: {
      practiceId: practice.id,
      status: "inactive",
    },
  });

  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
