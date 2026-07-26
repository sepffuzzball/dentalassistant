export function Recommendations({ recommendations }: { recommendations?: string[] }) {
  return (
    <div className="bg-card rounded-xl p-4 shadow-sm">
      <h3 className="text-sm font-semibold mb-4">Recommendations</h3>
      {recommendations && recommendations.length > 0 ? (
        <ul className="space-y-2">
          {recommendations.map((r, i) => (
            <li key={i} className="text-sm flex items-start gap-2">
              <span className="text-primary">-</span>
              {r}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No recommendations yet</p>
      )}
    </div>
  );
}
