import { prisma } from "@/lib/db";
import { getSessionPractice } from "@/lib/tenant";
import { CostForm } from "@/components/forms/cost-form";

export default async function CostsPage() {
  const practiceId = await getSessionPractice();

  const costs = await prisma.procedureCost.findMany({
    where: { practiceId },
    include: { procedure: true },
    orderBy: { procedure: { name: "asc" } },
  });

  const laborRates = await prisma.laborRate.findMany({
    where: { practiceId },
    orderBy: { effectiveFrom: "desc" },
    take: 3,
  });

  const overhead = await prisma.overheadExpense.findMany({
    where: { practiceId },
    orderBy: { category: "asc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Cost Configuration</h1>
      <div className="bg-card rounded-xl p-4 shadow-sm">
        <CostForm />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <h2 className="text-lg font-semibold mb-2">Procedure Costs</h2>
          <div className="space-y-2 text-sm">
            {costs.map((c) => (
              <div key={c.id} className="flex justify-between">
                <span>{c.procedure.cdtCode} {c.procedure.name}</span>
                <span>${c.supplyCost.toFixed(2)}/${c.labCost.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-lg font-semibold mb-2">Labor Rates</h2>
          <div className="space-y-2 text-sm">
            {laborRates.map((r) => (
              <div key={r.id} className="flex justify-between">
                <span>{r.role}</span>
                <span>${r.hourlyRate.toFixed(2)}/hr</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-lg font-semibold mb-2">Overhead</h2>
          <div className="space-y-2 text-sm">
            {overhead.map((o) => (
              <div key={o.id} className="flex justify-between">
                <span>{o.category}</span>
                <span>${o.monthlyAmount.toFixed(2)}/mo</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
