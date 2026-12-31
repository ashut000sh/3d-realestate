// Upright bars: one number per day or per week.
// <ColumnChart label="Page views per day" unit={["view", "views"]}
//              columns={[{ label: "26 Nov", value: 4 }, ...]} />
// name: a longer label for the reading and the table ("Week from 2 Nov").
// top: the end of the scale, to give charts that stand side by side the same one (niceTop).
// Point at a column, or press the arrow keys, to read its number. Screen readers get a table.
import { useState } from "react";

// A round number at or above max, so that the scale reads 0, 5, 10 and not 0, 3.5, 7
export function niceTop(max) {
  const half = Math.max(1, Math.ceil(max / 2));
  const power = 10 ** Math.floor(Math.log10(half));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 10].find((n) => n * power >= half) * power * 2;
}

export default function ColumnChart({ label, unit, columns, top }) {
  const [at, setAt] = useState(null); // the column being read
  const end = top ?? niceTop(Math.max(...columns.map((column) => column.value)));
  const inWords = (value) => `${value} ${unit[value === 1 ? 0 : 1]}`;

  function handleKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setAt((now) => Math.max(0, Math.min(columns.length - 1, (now ?? columns.length) + step)));
  }

  return (
    <div>
      <div className="flex gap-2">
        <div
          aria-hidden="true"
          className="-my-2 flex min-w-4 flex-col justify-between text-right text-xs text-muted tabular-nums"
        >
          <span>{end}</span>
          <span>{end / 2}</span>
          <span>0</span>
        </div>
        <div
          role="group"
          tabIndex={0}
          aria-label={`${label}. Read the numbers with the left and right arrow keys.`}
          onKeyDown={handleKeyDown}
          onBlur={() => setAt(null)}
          onPointerLeave={() => setAt(null)}
          className="relative h-32 flex-1"
        >
          {["top-0", "top-1/2", "bottom-0"].map((place) => (
            <div key={place} className={`absolute inset-x-0 border-t border-border ${place}`} />
          ))}
          <div className="absolute inset-0 flex gap-0.5">
            {columns.map((column, i) => (
              <div
                key={column.label}
                onPointerEnter={() => setAt(i)}
                className="flex flex-1 items-end justify-center"
              >
                <div
                  style={{ height: `${(column.value / end) * 100}%` }}
                  className={`w-full max-w-6 rounded-t-[6px] transition-colors ${at === i ? "bg-ink" : "bg-chart-1"}`}
                />
              </div>
            ))}
          </div>
          <div role="status">
            {at !== null && (
              <div
                style={{
                  left: `clamp(3.5rem, ${((at + 0.5) / columns.length) * 100}%, 100% - 3.5rem)`,
                }}
                className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 rounded-md bg-void px-3 py-2 text-center text-sm whitespace-nowrap text-white shadow-lift"
              >
                <p className="font-semibold">{inWords(columns[at].value)}</p>
                <p className="text-white/80">{columns[at].name ?? columns[at].label}</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between pl-6 text-xs text-muted">
        <span>{columns[0].label}</span>
        <span>{columns.at(-1).label}</span>
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {columns.map((column) => (
            <tr key={column.label}>
              <th scope="row">{column.name ?? column.label}</th>
              <td>{inWords(column.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
