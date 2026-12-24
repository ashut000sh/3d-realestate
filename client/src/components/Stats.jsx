// Key numbers at the top of a dashboard, between two lines instead of in boxes.
// <Stats items={[{ label: "Live listings", value: 6 }, { label: "Views", value: 120, hint: "Last 30 days" }]} />
// value null = still loading.
import { Skeleton } from "./Loader.jsx";

// The first number of a line starts at the page's edge; an odd last one on phones takes the whole line
const THREE = {
  grid: "sm:grid-cols-3",
  cell: "max-sm:odd:pl-0 max-sm:last:odd:col-span-2 sm:nth-[3n+1]:pl-0",
};
const FOUR = { grid: "md:grid-cols-4", cell: "max-md:odd:pl-0 md:nth-[4n+1]:pl-0" };

export default function Stats({ items, className = "" }) {
  const { grid, cell } = items.length === 3 ? THREE : FOUR;
  return (
    <dl className={`grid grid-cols-2 gap-px border-y border-border bg-border ${grid} ${className}`}>
      {items.map((item) => (
        <div key={item.label} className={`flex flex-col bg-background px-4 py-5 xl:px-6 ${cell}`}>
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd className="mt-2 text-3xl font-medium tracking-tight tabular-nums">
            {item.value === null || item.value === undefined ? (
              <Skeleton className="my-1 h-8 w-16" />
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
