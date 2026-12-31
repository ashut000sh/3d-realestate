// Key numbers at the top of a dashboard, one white tile for each. Real data only.
// <Stats items={[{ label: "Live listings", value: 6, icon: "home", tone: "green" },
//                { label: "Views", value: 120, hint: "Last 30 days", icon: "eye", tone: "brass" }]} />
// tone: green | brass | brick | dusk: the ground of the icon, so that a tile is found again at a glance.
// value null = still loading.
import Icon from "./Icon.jsx";
import { Skeleton } from "./Loader.jsx";

const TONES = {
  green: "bg-primary-soft text-primary",
  brass: "bg-brass-soft text-warning",
  brick: "bg-brick-soft text-brick",
  dusk: "bg-dusk-soft text-dusk",
};
const ORDER = ["green", "brass", "brick", "dusk"];

export default function Stats({ items, className = "" }) {
  // An odd last tile on phones takes the whole line
  const grid =
    items.length === 3 ? "sm:grid-cols-3 max-sm:[&>*:last-child]:col-span-2" : "md:grid-cols-4";
  return (
    <dl className={`grid grid-cols-2 gap-3 lg:gap-4 ${grid} ${className}`}>
      {items.map((item, i) => (
        <div
          key={item.label}
          className="flex flex-col rounded-card bg-surface p-4 shadow-soft ring-1 ring-ink/5 lg:p-5"
        >
          <dt className="flex items-center gap-3 text-sm leading-tight font-medium text-muted">
            {item.icon && (
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${TONES[item.tone ?? ORDER[i % 4]]}`}
              >
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
            )}
            {item.label}
          </dt>
          <dd className="mt-auto pt-3 text-3xl font-semibold tracking-tight text-ink tabular-nums">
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
