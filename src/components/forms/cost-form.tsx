"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { laborRateSchema, overheadSchema } from "@/lib/validation";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createLaborRate, createOverheadExpense } from "@/app/actions/costs";

export function CostForm() {
  const [error, setError] = useState("");
  const [formType, setFormType] = useState<"labor" | "overhead">("labor");
  const router = useRouter();

  const laborForm = useForm({ resolver: zodResolver(laborRateSchema) });
  const overheadForm = useForm({ resolver: zodResolver(overheadSchema) });

  const onSubmit = async (data: any) => {
    try {
      if (formType === "labor") {
        await createLaborRate(data);
      } else {
        await createOverheadExpense(data);
      }
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4 max-w-md">
      <div className="flex gap-4">
        <button onClick={() => setFormType("labor")} className={`px-4 py-2 rounded-md text-sm ${formType === "labor" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
          Labor Rate
        </button>
        <button onClick={() => setFormType("overhead")} className={`px-4 py-2 rounded-md text-sm ${formType === "overhead" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
          Overhead
        </button>
      </div>

      {formType === "labor" && (
        <form onSubmit={laborForm.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-sm">Role</label>
            <select {...laborForm.register("role")} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
              <option value="">Select role...</option>
              <option value="DOCTOR">Doctor</option>
              <option value="HYGIENIST">Hygienist</option>
              <option value="ASSISTANT">Assistant</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Hourly Rate</label>
            <input
              type="number"
              step="0.01"
              {...laborForm.register("hourlyRate", { valueAsNumber: true })}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
            />
          </div>
          <div>
            <label className="text-sm">Effective From</label>
            <input
              type="datetime-local"
              {...laborForm.register("effectiveFrom")}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
            />
          </div>
          <div>
            <label className="text-sm">Effective To (optional)</label>
            <input
              type="datetime-local"
              {...laborForm.register("effectiveTo")}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button type="submit" className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm">
            Update Rate
          </button>
        </form>
      )}

      {formType === "overhead" && (
        <form onSubmit={overheadForm.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-sm">Category</label>
            <input
              {...overheadForm.register("category")}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
            />
          </div>
          <div>
            <label className="text-sm">Monthly Amount</label>
            <input
              type="number"
              step="0.01"
              {...overheadForm.register("monthlyAmount", { valueAsNumber: true })}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
            />
          </div>
          <div>
            <label className="text-sm">Effective From</label>
            <input
              type="datetime-local"
              {...overheadForm.register("effectiveFrom")}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
            />
          </div>
          <div>
            <label className="text-sm">Effective To (optional)</label>
            <input
              type="datetime-local"
              {...overheadForm.register("effectiveTo")}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button type="submit" className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm">
            Update Overhead
          </button>
        </form>
      )}
    </div>
  );
}
