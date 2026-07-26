export function KpiCard({ title, value, prefix, suffix }: { title: string; value: string; prefix?: string; suffix?: string }) {
  return (
    <div className="bg-card rounded-xl p-4 shadow-sm">
      <h3 className="text-sm text-muted-foreground">{title}</h3>
      <p className="text-2xl font-bold">
        {prefix}{value}{suffix}
      </p>
    </div>
  );
}
