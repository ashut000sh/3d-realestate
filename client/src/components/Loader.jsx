// Shared loading states.
// <Loader label="Loading messages" />           spinner with text
// <Loader fullScreen />                          in the middle of an empty page
// <Skeleton className="h-40" />                  grey block in the shape of what is coming
// <RowsSkeleton rows={4} />                      white box with grey lines: a table or a list
// <RowsSkeleton rows={2} picture />              white cards with a photo: my listings, my bookings
// <RowsSkeleton plain />                         without the box, inside a Panel
export default function Loader({ label = "Loading", fullScreen = false }) {
  const spinner = (
    <div role="status" className="flex items-center gap-3 text-muted">
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary"
      />
      {label}…
    </div>
  );
  if (!fullScreen) return spinner;
  return <div className="flex min-h-[50vh] items-center justify-center">{spinner}</div>;
}

export function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`skeleton ${className}`} />;
}

export function RowsSkeleton({ rows = 4, picture = false, plain = false }) {
  if (picture) {
    return (
      <div aria-hidden="true" className="grid gap-4">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="grid rounded-card bg-surface p-1.5 shadow-soft ring-1 ring-ink/5 sm:grid-cols-[14rem_minmax(0,1fr)]"
          >
            <Skeleton className="aspect-2/1 rounded-photo sm:aspect-auto sm:min-h-48" />
            <div className="p-3 pt-4 sm:px-6">
              <Skeleton className="h-6 w-3/5" />
              <Skeleton className="mt-4 h-4 w-2/5" />
              <Skeleton className="mt-8 h-4 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={
        plain ? "" : "overflow-hidden rounded-card bg-surface shadow-soft ring-1 ring-ink/5"
      }
    >
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 border-b border-border px-4 py-5 last:border-b-0 sm:gap-6 sm:px-6"
        >
          <div className="min-w-0 flex-1">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="mt-3 h-4 w-2/5" />
          </div>
          <Skeleton className="h-6 w-16 shrink-0 sm:w-24" />
        </div>
      ))}
    </div>
  );
}
