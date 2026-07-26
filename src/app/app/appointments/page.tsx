import { prisma } from "@/lib/db";
import { getSessionPractice, getSessionRole } from "@/lib/tenant";
import { AppointmentForm } from "@/components/forms/appointment-form";

export default async function AppointmentsPage() {
  const practiceId = await getSessionPractice();
  const role = await getSessionRole();

  const appointments = await prisma.appointment.findMany({
    where: { practiceId },
    include: {
      provider: true,
      insurancePlan: true,
      appointmentProcedures: {
        include: { procedure: true },
      },
    },
    orderBy: { date: "desc" },
  });

  const providers = await prisma.provider.findMany({
    where: { practiceId },
    select: { id: true, name: true, providerType: true },
  });
  const insurancePlans = await prisma.insurancePlan.findMany({
    where: { practiceId },
    select: { id: true, name: true },
  });
  const procedures = await prisma.procedure.findMany({
    where: { practiceId },
    select: { id: true, cdtCode: true, name: true, providerType: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Appointments</h1>
      {(role === "OWNER" || role === "ADMIN") && (
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <AppointmentForm providers={providers} insurancePlans={insurancePlans} procedures={procedures} />
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-4 py-2 text-left">Date</th>
              <th className="px-4 py-2 text-left">Label</th>
              <th className="px-4 py-2 text-left">Provider</th>
              <th className="px-4 py-2 text-left">Type</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left">Insurance</th>
              <th className="px-4 py-2 text-left text-right">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((apt) => (
              <tr key={apt.id} className="border-b border-border hover:bg-muted/50">
                <td className="px-4 py-2">{new Date(apt.date).toLocaleDateString()}</td>
                <td className="px-4 py-2 font-medium">{apt.label}</td>
                <td className="px-4 py-2">{apt.provider.name}</td>
                <td className="px-4 py-2">{apt.appointmentType}</td>
                <td className="px-4 py-2">{apt.status}</td>
                <td className="px-4 py-2">{apt.insurancePlan?.name ?? "None"}</td>
                <td className="px-4 py-2 text-right">${apt.expectedRevenue.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {appointments.length === 0 && (
        <p className="text-center text-muted-foreground">No appointments yet</p>
      )}
    </div>
  );
}
