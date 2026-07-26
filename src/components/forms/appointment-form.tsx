"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { appointmentSchema } from "@/lib/validation";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAppointment } from "@/app/actions/appointments";

interface Provider {
  id: string;
  name: string;
  providerType: string;
}
interface InsurancePlan {
  id: string;
  name: string;
}
interface Procedure {
  id: string;
  cdtCode: string;
  name: string;
  providerType: string;
}

interface AppointmentFormProps {
  providers: Provider[];
  insurancePlans: InsurancePlan[];
  procedures: Procedure[];
}

export function AppointmentForm({ providers, insurancePlans, procedures }: AppointmentFormProps) {
  const [error, setError] = useState("");
  const router = useRouter();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(appointmentSchema as any),
  });

  const onSubmit = async (data: any) => {
    try {
      // Convert blank insurancePlanId to undefined
      if (data.insurancePlanId === "" || data.insurancePlanId === null) {
        data.insurancePlanId = undefined;
      }
      // Ensure procedureIds are unique
      if (Array.isArray(data.procedureIds)) {
        data.procedureIds = [...new Set(data.procedureIds)];
      }
      await createAppointment(data);
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
      <div>
        <label className="text-sm">Date</label>
        <input
          type="datetime-local"
          {...register("date")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.date?.message && <p className="text-xs text-destructive mt-1">{String(errors.date.message)}</p>}
      </div>
      <div>
        <label className="text-sm">Label</label>
        <input
          {...register("label")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.label?.message && <p className="text-xs text-destructive mt-1">{String(errors.label.message)}</p>}
      </div>
      <div>
        <label className="text-sm">Type</label>
        <select {...register("appointmentType")} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
          <option value="DOCTOR">Doctor</option>
          <option value="HYGIENE">Hygiene</option>
        </select>
      </div>
      <div>
        <label className="text-sm">Provider</label>
        <select {...register("providerId")} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
          <option value="">Select provider...</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>{p.name} ({p.providerType})</option>
          ))}
        </select>
        {errors.providerId?.message && <p className="text-xs text-destructive mt-1">{String(errors.providerId.message)}</p>}
      </div>
      <div>
        <label className="text-sm">Insurance Plan (optional)</label>
        <select {...register("insurancePlanId")} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
          <option value="">None</option>
          {insurancePlans.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-sm">Scheduled Minutes</label>
        <input
          type="number"
          {...register("scheduledMinutes", { valueAsNumber: true })}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
      </div>
      <div>
        <label className="text-sm">Doctor Exam Minutes</label>
        <input
          type="number"
          {...register("doctorExamMinutes", { valueAsNumber: true })}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
      </div>
      <div>
        <label className="text-sm">Assistant Count</label>
        <input
          type="number"
          {...register("assistantCount", { valueAsNumber: true })}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
      </div>
      <div>
        <label className="text-sm">Expected Revenue</label>
        <input
          type="number"
          step="0.01"
          {...register("expectedRevenue", { valueAsNumber: true })}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.expectedRevenue?.message && <p className="text-xs text-destructive mt-1">{String(errors.expectedRevenue.message)}</p>}
      </div>
      <div>
        <label className="text-sm">Status</label>
        <select {...register("status")} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      <div>
        <label className="text-sm">Procedures (select multiple)</label>
        <select multiple size={5} {...register("procedureIds")} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
          {procedures.map((p) => (
            <option key={p.id} value={p.id}>{p.cdtCode} {p.name}</option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <button type="submit" className="w-full bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm hover:opacity-90">
        Create Appointment
      </button>
    </form>
  );
}
