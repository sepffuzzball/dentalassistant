import { getDashboard } from "@/lib/analytics";
import { KpiCard } from "@/components/app/kpi-card";
import { Charts } from "@/components/app/charts";
import { Recommendations } from "@/components/app/recommendations";

export default async function DashboardPage() {
  const d = await getDashboard();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard title="Revenue" value={`${d.totalRevenue.toFixed(2)}`} prefix="$" />
        <KpiCard title="Profit" value={`${d.totalProfit.toFixed(2)}`} prefix="$" />
        <KpiCard
          title="Margin"
          value={d.margin ? `${d.margin.toFixed(1)}%` : "N/A"}
        />
        <KpiCard title="Productive Hours" value={`${d.productiveHours.toFixed(1)}`} suffix=" hrs" />
      </div>

      <Charts
        procedureChart={d.procedureChart}
        insuranceChart={d.insuranceChart}
        costChart={d.costChart}
        trendChart={d.trendChart}
      />

      {d.recommendations && d.recommendations.length > 0 && (
        <Recommendations recommendations={d.recommendations} />
      )}
    </div>
  );
}
