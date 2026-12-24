// The distances measured in the 3D tour, and what to click next.
// <MeasurePanel measuring={true} waitingSecondPoint={false} measurements={[{ id, meters }]}
//               onRemove={(id) => ...} onClear={...} />
import Icon from "../../components/Icon.jsx";
import { formatLength } from "./TourViewer.js";

export default function MeasurePanel({
  measuring,
  waitingSecondPoint,
  measurements,
  onRemove,
  onClear,
}) {
  return (
    <section
      aria-label="Measurements"
      className="tour-panel absolute top-16 right-edge-2 z-20 w-72 animate-fade-in p-4 max-sm:left-2 max-sm:w-auto sm:top-20 sm:right-edge-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Measurements</h2>
        {measurements.length > 0 && (
          <button type="button" onClick={onClear} className="link -my-3 h-11 text-sm">
            Remove all
          </button>
        )}
      </div>
      {measuring && (
        <p role="status" className="mt-2 rounded-md bg-info-soft px-3 py-2 text-sm text-info">
          {waitingSecondPoint
            ? "Choose the second point. Esc cancels."
            : "Choose the first point on the model."}
        </p>
      )}
      {measurements.length > 0 && (
        <ol className="mt-2 max-h-48 overflow-y-auto">
          {measurements.map((m, i) => (
            <li
              key={m.id}
              className="flex h-9 items-center justify-between gap-2 border-t border-border text-sm first:border-t-0 max-lg:h-11"
            >
              <span className="w-6 text-muted tabular-nums">{i + 1}</span>
              <span className="flex-1 font-semibold tabular-nums">{formatLength(m.meters)}</span>
              <button
                type="button"
                onClick={() => onRemove(m.id)}
                aria-label={`Remove measurement ${i + 1}`}
                className="-mr-3 flex h-9 w-9 items-center justify-center rounded-md text-muted transition-colors hover:text-text max-lg:h-11 max-lg:w-11"
              >
                <Icon name="x" className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
