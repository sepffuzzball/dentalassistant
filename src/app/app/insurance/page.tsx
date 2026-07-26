import { prisma } from "@/lib/db";
import { getSessionPractice } from "@/lib/tenant";

export default async function InsurancePage() {
  const practiceId = await getSessionPractice();

  const plans = await prisma.insurancePlan.findMany({
    where: { practiceId },
    include: {
      appointments: {
        include: { appointmentProcedures: { include: { procedure: true } } },
      },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Insurance Plans</h1>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-4 py-2 text-left">Plan Name</th>
              <th className="px-4 py-2 text-right">Appointments</th>
              <th className="px-4 py-2 text-right">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((plan) => {
              const revenue = plan.appointments.reduce((acc, a) => acc + Number(a.expectedRevenue), 0);
              return (
                <tr key={plan.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-4 py-2 font-medium">{plan.name}</td>
                  <td className="px-4 py-2 text-right">{plan.appointments.length}</td>
                  <td className="px-4 py-2 text-right">${revenue.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
