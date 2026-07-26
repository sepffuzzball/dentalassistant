"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { procedureCostSchema } from "@/lib/validation";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProcedureCost } from "@/app/actions/costs";

interface ProcedureFormProps {
  procedures: Array<{ id: string; code: string; name: string }>;
}

export function ProcedureForm({ procedures }: ProcedureFormProps) {
  const [error, setError] = useState("");
  const router = useRouter();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(procedureCostSchema),
    defaultValues: { effectiveTo: "" },
  });

  const onSubmit = async (data: any) => {
    try {
      await createProcedureCost(data);
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
      <div>
        <label className="text-sm">Procedure</label>
        <select {...register("procedureId")} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
          <option value="">Select procedure...</option>
          {procedures.map((p) => (
            <option key={p.id} value={p.id}>{p.code} {p.name}</option>
          ))}
        </select>
        {errors.procedureId && <p className="text-xs text-destructive mt-1">{String(errors.procedureId.message)}</p>}
      </div>
      <div>
        <label className="text-sm">Supply Cost</label>
        <input
          type="number"
          step="0.01"
          {...register("supplyCost", { valueAsNumber: true })}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.supplyCost?.message && <p className="text-xs text-destructive mt-1">{String(errors.supplyCost.message)}</p>}
      </div>
      <div>
        <label className="text-sm">Lab Cost</label>
        <input
          type="number"
          step="0.01"
          {...register("labCost", { valueAsNumber: true })}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.labCost?.message && <p className="text-xs text-destructive mt-1">{String(errors.labCost.message)}</p>}
      </div>
      <div>
        <label className="text-sm">Effective From</label>
        <input
          type="datetime-local"
          {...register("effectiveFrom")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
      </div>
      <div>
        <label className="text-sm">Effective To (optional)</label>
        <input
          type="datetime-local"
          {...register("effectiveTo")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm">
          Update Cost
        </button>
      </div>
    </form>
  );
}
