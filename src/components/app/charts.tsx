"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from "recharts";

interface ChartProps {
  procedureChart?: Array<{ name: string; revenue: number; profit: number; margin: number; profitPerHour: number; volume: number }>;
  insuranceChart?: Array<{ name: string; revenue: number; profit: number; margin: number }>;
  costChart?: Array<{ name: string; value: number }>;
  trendChart?: Array<{ date: string; revenue: number; profit: number }>;
}

export function Charts({ procedureChart, insuranceChart, costChart, trendChart }: ChartProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {procedureChart && procedureChart.length > 0 && (
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold mb-4">Top Procedures by Revenue</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={procedureChart}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="revenue" fill="hsl(170, 50%, 30%)" />
              <Bar dataKey="profit" fill="hsl(10, 60%, 45%)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {costChart && costChart.length > 0 && (
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold mb-4">Cost Breakdown (Recent Appointment)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={costChart} dataKey="value" cx="50%" cy="50%" outerRadius={80}>
                {costChart.map((entry, i) => (
                  <Cell key={i} fill={i === 0 ? "hsl(170, 50%, 30%)" : "hsl(10, 60%, 45%)"} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {insuranceChart && insuranceChart.length > 0 && (
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold mb-4">Payer Profitability</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={insuranceChart}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="revenue" fill="hsl(170, 50%, 30%)" />
              <Bar dataKey="profit" fill="hsl(10, 60%, 45%)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {trendChart && trendChart.length > 0 && (
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold mb-4">Revenue & Profit Trend (Last 5 Appts)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trendChart}>
              <CartesianGrid strokeDasharray="1 2" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line dataKey="revenue" stroke="hsl(170, 50%, 35%)" />
              <Line dataKey="profit" stroke="hsl(10, 60%, 45%)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
