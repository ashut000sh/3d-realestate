// Small white card over the map while a walking route is shown.
// <RouteCard state={{ status: "loading" | "ready" | "error", target, data, error }} onClear={...} />
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import { formatDistance } from "./nearbyCategories.js";

export default function RouteCard({ state, onClear }) {
  const { status, target, data, error } = state;
  return (
    <div
      className="rounded-card border border-border bg-surface pb-4 pl-4 shadow-lift"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Icon name="walk" /> On foot
        </p>
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove the route"
          className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:text-text"
        >
          <Icon name="x" />
        </button>
      </div>

      <div className="pr-4">
        {status === "loading" && (
          <>
            <span className="sr-only">Finding the walking route</span>
            <Skeleton className="h-7 w-28" />
            <Skeleton className="mt-2 h-4 w-full" />
          </>
        )}

        {status === "error" && (
          <p className="flex items-start gap-2 text-sm text-danger">
            <Icon name="alert" className="mt-0.5 h-4 w-4" /> {error}
          </p>
        )}

        {status === "ready" && data && (
          <>
            <p className="text-xl font-semibold tabular-nums">
              {data.approximate && "About "}
              {data.durationMinutes} min
              <span className="text-base font-normal text-muted">
                , {formatDistance(data.distanceMeters)}
              </span>
            </p>
            <p className="line-clamp-2 text-sm text-muted">To {target.name}</p>
            {data.approximate && (
              <p className="mt-2 text-sm text-warning">
                The street route is not available at the moment. This is measured in a straight
                line.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
