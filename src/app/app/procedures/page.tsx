import { prisma } from "@/lib/db";
import { getSessionPractice, getSessionRole } from "@/lib/tenant";
import { ProcedureForm } from "@/components/forms/procedure-form";

export default async function ProceduresPage() {
  const practiceId = await getSessionPractice();
  const role = await getSessionRole();

  const now = new Date();

  const procedures = await prisma.procedure.findMany({
    where: { practiceId },
    include: {
      procedureCosts: {
        where: {
          effectiveFrom: { lte: now },
          OR: [
            { effectiveTo: null },
            { effectiveTo: { gte: now } },
          ],
        },
        orderBy: { effectiveFrom: "desc" },
        take: 1,
      },
    },
    orderBy: { name: "asc" },
  });

  // For the form select
  const procedureOptions = procedures.map((p) => ({
    id: p.id,
    code: p.cdtCode,
    name: p.name,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Procedures</h1>
      {(role === "OWNER" || role === "ADMIN") && (
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <ProcedureForm procedures={procedureOptions} />
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-4 py-2 text-left">CDT Code</th>
              <th className="px-4 py-2 text-left">Name</th>
              <th className="px-4 py-2 text-left">Type</th>
              <th className="px-4 py-2 text-right">Supply Cost</th>
              <th className="px-4 py-2 text-right">Lab Cost</th>
              <th className="px-4 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {procedures.map((proc) => {
              const cost = proc.procedureCosts[0];
              const total = cost ? Number(cost.supplyCost) + Number(cost.labCost) : 0;
              return (
                <tr key={proc.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-4 py-2 font-medium">{proc.cdtCode}</td>
                  <td className="px-4 py-2">{proc.name}</td>
                  <td className="px-4 py-2">{proc.providerType}</td>
                  <td className="px-4 py-2 text-right">{cost ? `$${cost.supplyCost.toFixed(2)}` : "N/A"}</td>
                  <td className="px-4 py-2 text-right">{cost ? `$${cost.labCost.toFixed(2)}` : "N/A"}</td>
                  <td className="px-4 py-2 text-right font-semibold">${total.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
