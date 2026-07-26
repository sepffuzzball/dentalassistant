-- CreateEnum
CREATE TYPE "UserRole" AS enum ('OWNER', 'ADMIN', 'ANALYST');
CREATE TYPE "ProviderType" AS enum ('DOCTOR', 'HYGIENIST', 'ASSISTANT');
CREATE TYPE "AppointmentType" AS enum ('DOCTOR', 'HYGIENE');
CREATE TYPE "AppointmentStatus" AS enum ('SCHEDULED', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Practice" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Practice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'ANALYST',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "User_email_key" UNIQUE ("email")
);

CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "stripeCustomerId" TEXT,
    "stripeSubscriptionId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Subscription_practiceId_key" UNIQUE ("practiceId"),
    CONSTRAINT "Subscription_stripeCustomerId_key" UNIQUE ("stripeCustomerId"),
    CONSTRAINT "Subscription_stripeSubscriptionId_key" UNIQUE ("stripeSubscriptionId")
);

CREATE TABLE "StripeEvent" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "stripeEventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StripeEvent_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StripeEvent_stripeEventId_key" UNIQUE ("stripeEventId"),
    CONSTRAINT "StripeEvent_practiceId_stripeEventId_key" UNIQUE ("practiceId", "stripeEventId")
);

CREATE TABLE "Provider" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "providerType" "ProviderType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Provider_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Provider_practiceId_id_key" UNIQUE ("practiceId", "id"),
    CONSTRAINT "Provider_practiceId_name_key" UNIQUE ("practiceId", "name")
);

CREATE TABLE "InsurancePlan" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "InsurancePlan_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "InsurancePlan_practiceId_id_key" UNIQUE ("practiceId", "id"),
    CONSTRAINT "InsurancePlan_practiceId_name_key" UNIQUE ("practiceId", "name")
);

CREATE TABLE "Procedure" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "cdtCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "providerType" "ProviderType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Procedure_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Procedure_practiceId_id_key" UNIQUE ("practiceId", "id"),
    CONSTRAINT "Procedure_practiceId_cdtCode_key" UNIQUE ("practiceId", "cdtCode")
);

CREATE TABLE "ProcedureCost" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "procedureId" TEXT NOT NULL,
    "supplyCost" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "labCost" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProcedureCost_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProcedureCost_practiceId_procedureId_effectiveFrom_key" UNIQUE ("practiceId", "procedureId", "effectiveFrom")
);

CREATE TABLE "LaborRate" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "role" "ProviderType" NOT NULL,
    "hourlyRate" DECIMAL(14,4) NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LaborRate_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "LaborRate_practiceId_role_effectiveFrom_key" UNIQUE ("practiceId", "role", "effectiveFrom")
);

CREATE TABLE "OverheadExpense" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "monthlyAmount" DECIMAL(14,4) NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OverheadExpense_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "OverheadExpense_practiceId_category_effectiveFrom_key" UNIQUE ("practiceId", "category", "effectiveFrom")
);

CREATE TABLE "Appointment" (
    "id" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "label" TEXT NOT NULL,
    "appointmentType" "AppointmentType" NOT NULL,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
    "providerId" TEXT NOT NULL,
    "insurancePlanId" TEXT,
    "scheduledMinutes" INTEGER NOT NULL,
    "doctorExamMinutes" INTEGER NOT NULL DEFAULT 0,
    "assistantCount" INTEGER NOT NULL DEFAULT 0,
    "expectedRevenue" DECIMAL(14,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Appointment_practiceId_id_key" UNIQUE ("practiceId", "id")
);

CREATE TABLE "AppointmentProcedure" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "practiceId" TEXT NOT NULL,
    "procedureId" TEXT NOT NULL,
    "quantity" DECIMAL(8,2) NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AppointmentProcedure_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AppointmentProcedure_practiceId_appointmentId_procedureId_key" UNIQUE ("practiceId", "appointmentId", "procedureId")
);

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StripeEvent" ADD CONSTRAINT "StripeEvent_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Provider" ADD CONSTRAINT "Provider_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InsurancePlan" ADD CONSTRAINT "InsurancePlan_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Procedure" ADD CONSTRAINT "Procedure_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ProcedureCost" ADD CONSTRAINT "ProcedureCost_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "LaborRate" ADD CONSTRAINT "LaborRate_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "OverheadExpense" ADD CONSTRAINT "OverheadExpense_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AppointmentProcedure" ADD CONSTRAINT "AppointmentProcedure_practiceId_fkey" FOREIGN KEY ("practiceId") REFERENCES "Practice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Composite foreign keys
ALTER TABLE "ProcedureCost" ADD CONSTRAINT "ProcedureCost_procedureId_fkey" FOREIGN KEY ("practiceId", "procedureId") REFERENCES "Procedure"("practiceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_providerId_fkey" FOREIGN KEY ("practiceId", "providerId") REFERENCES "Provider"("practiceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_insurancePlanId_fkey" FOREIGN KEY ("practiceId", "insurancePlanId") REFERENCES "InsurancePlan"("practiceId", "id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AppointmentProcedure" ADD CONSTRAINT "AppointmentProcedure_appointmentId_fkey" FOREIGN KEY ("practiceId", "appointmentId") REFERENCES "Appointment"("practiceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AppointmentProcedure" ADD CONSTRAINT "AppointmentProcedure_procedureId_fkey" FOREIGN KEY ("practiceId", "procedureId") REFERENCES "Procedure"("practiceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
