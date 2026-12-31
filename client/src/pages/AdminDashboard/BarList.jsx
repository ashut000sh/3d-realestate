// Lying bars: a name, a bar and a number per row.
// <BarList rows={[{ label: "Kathmandu", value: 4, of: 5 }]} />
// of: the whole that value is a part of. It shows as a paler bar behind it and as "4 of 5".
export default function BarList({ rows }) {
  const end = Math.max(1, ...rows.map((row) => row.of ?? row.value));
  const width = (value) => ({ width: `${(value / end) * 100}%` });

  return (
    <ul className="grid gap-3 text-sm">
      {rows.map((row) => (
        <li
          key={row.label}
          className="grid grid-cols-[9.5rem_minmax(0,1fr)_auto] items-center gap-4"
        >
          <span>{row.label}</span>
          <span aria-hidden="true" className="relative h-3">
            {row.of !== undefined && (
              <span
                className="absolute inset-y-0 rounded-r-sm bg-chart-1/25"
                style={width(row.of)}
              />
            )}
            <span className="absolute inset-y-0 rounded-r-sm bg-chart-1" style={width(row.value)} />
          </span>
          <span className="min-w-12 text-right tabular-nums">
            <span className="font-semibold">{row.value}</span>
            {row.of !== undefined && <span className="text-muted"> of {row.of}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
