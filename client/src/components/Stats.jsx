// Key numbers at the top of a dashboard.
// <Stats items={[{ label: "Live listings", value: 6 }, { label: "Views", value: 120, hint: "Last 30 days" }]} />
// value null = still loading.
import { Skeleton } from "./Loader.jsx";

export default function Stats({ items, className = "" }) {
  return (
    <dl
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border ${items.length === 3 ? "sm:grid-cols-3" : "md:grid-cols-4"} ${className}`}
    >
      {items.map((item) => (
        <div key={item.label} className="flex flex-col bg-surface p-4 xl:px-6">
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {item.value === null || item.value === undefined ? (
              <Skeleton className="my-1 h-6 w-12" />
            ) : (
              item.value
            )}
          </dd>
          {item.hint && <dd className="text-sm text-muted">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
