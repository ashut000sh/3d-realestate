// Month calendar for picking a short stay: check-in, then check-out. No library.
// Two months side by side on wide screens, one on phones.
//
// <StayCalendar
//   blocked={[{ start: "2026-12-20", end: "2026-12-23" }]}  // nights start..end-1 are taken
//   checkIn="2026-12-10" checkOut={null}
//   maxDate="2027-11-26"                                    // last day that can be picked
//   onChange={({ checkIn, checkOut }) => ...}
// />
//
// Rules: past days and booked nights can't be picked. A booked day can still be the CHECK-OUT
// when it's the first booked day after your check-in (the next guest arrives as you leave).
// A stay that would cross a booked night is refused with a message.
import { useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  localToday,
  monthGrid,
  monthLabel,
  shortDate,
  startOfMonth,
} from "../utils/dates.js";
import Icon from "./Icon.jsx";
import Notice from "./Notice.jsx";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const MONTH_BUTTON =
  "flex h-11 w-11 items-center justify-center rounded-full bg-background transition-colors hover:bg-ink-soft hover:text-white disabled:pointer-events-none disabled:opacity-40";

// A day in the explanation below the calendar
const SAMPLE = "relative flex h-7 w-7 items-center justify-center rounded-full text-xs";

export default function StayCalendar({ blocked = [], checkIn, checkOut, maxDate, onChange }) {
  const today = localToday();
  const [month, setMonth] = useState(() => startOfMonth(checkIn || today));
  const [hovered, setHovered] = useState(null);
  const [notice, setNotice] = useState("");

  // Every booked night, for quick lookups
  const bookedNights = useMemo(() => {
    const nights = new Set();
    blocked.forEach(({ start, end }) => {
      for (let d = start; d < end; d = addDays(d, 1)) nights.add(d);
    });
    return nights;
  }, [blocked]);

  const pickingCheckOut = Boolean(checkIn && !checkOut);
  // First booked night on or after check-in: the latest possible check-out
  const firstBooked = useMemo(() => {
    if (!checkIn) return null;
    return [...bookedNights].filter((d) => d >= checkIn).sort()[0] ?? null;
  }, [bookedNights, checkIn]);

  const isPast = (d) => d < today;
  const isBooked = (d) => bookedNights.has(d);
  const isCheckoutOnly = (d) => pickingCheckOut && d > checkIn && d === firstBooked;
  const isDisabled = (d) =>
    isPast(d) || (maxDate && d > maxDate) || (isBooked(d) && !isCheckoutOnly(d));

  function handleClick(d) {
    setNotice("");
    if (!pickingCheckOut || d <= checkIn) {
      onChange({ checkIn: d, checkOut: null });
      return;
    }
    if (firstBooked && d > firstBooked) {
      setNotice(
        `Your stay cannot include booked nights. ${shortDate(firstBooked)} is taken, so check out ` +
          `on or before ${shortDate(firstBooked)}, or choose other dates.`,
      );
      return;
    }
    onChange({ checkIn, checkOut: d });
  }

  // Range to paint: the chosen stay, or a preview while hovering a check-out
  const rangeEnd = checkOut || (pickingCheckOut && hovered > checkIn ? hovered : null);
  const previewBlocked = !checkOut && rangeEnd && firstBooked && rangeEnd > firstBooked;

  const firstMonth = startOfMonth(today);
  const lastMonth = maxDate ? startOfMonth(maxDate) : addMonths(today, 12);

  function renderMonth(monthStart, className = "") {
    return (
      <div className={className}>
        <p className="mb-3 text-center text-lg font-semibold tracking-tight">
          {monthLabel(monthStart)}
        </p>
        <div className="grid grid-cols-7 text-center text-sm text-muted">
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <div role="grid" aria-label={monthLabel(monthStart)} className="mt-1 space-y-1">
          {monthGrid(monthStart).map((week, i) => (
            <div key={i} role="row" className="grid grid-cols-7">
              {week.map((d, j) => {
                if (!d) return <span key={j} role="gridcell" />;
                const disabled = isDisabled(d);
                const booked = isBooked(d) && !isCheckoutOnly(d);
                const isStart = d === checkIn;
                const isEnd = d === rangeEnd;
                const inRange = checkIn && rangeEnd && d > checkIn && d < rangeEnd;
                const tint = previewBlocked ? "bg-danger-soft" : "bg-primary-soft";
                const label =
                  `${shortDate(d, true)}` +
                  (booked ? ", booked" : "") +
                  (isCheckoutOnly(d) ? ", check-out only" : "") +
                  (isStart ? ", check-in" : "") +
                  (d === checkOut ? ", check-out" : "");
                return (
                  <div key={d} role="gridcell" className={`relative ${inRange ? tint : ""}`}>
                    {/* The first and last day join the coloured range on one side only */}
                    {((isStart && rangeEnd) || (isEnd && checkIn)) && (
                      <span
                        className={`absolute inset-y-0 w-1/2 ${tint} ${isStart ? "right-0" : "left-0"}`}
                      />
                    )}
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={label}
                      aria-pressed={isStart || d === checkOut}
                      title={
                        booked
                          ? "Booked"
                          : isCheckoutOnly(d)
                            ? "Check-out only: the next guest arrives this day"
                            : undefined
                      }
                      onClick={() => handleClick(d)}
                      onMouseEnter={() => setHovered(d)}
                      onMouseLeave={() => setHovered(null)}
                      className={`relative mx-auto flex h-11 w-full max-w-11 items-center justify-center rounded-full transition-colors ${
                        isStart || (isEnd && checkIn)
                          ? "bg-primary font-semibold text-on-ink"
                          : booked
                            ? "cursor-not-allowed bg-subtle text-muted line-through"
                            : disabled
                              ? "cursor-not-allowed text-control"
                              : "font-medium hover:bg-primary-soft"
                      } ${d === today && !isStart ? "ring-1 ring-control ring-inset" : ""}`}
                    >
                      {Number(d.slice(8))}
                      {isCheckoutOnly(d) && !isEnd && (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-primary" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-lg font-semibold tracking-tight" aria-live="polite">
          {!checkIn
            ? "Choose your check-in date"
            : pickingCheckOut
              ? `Check-in ${shortDate(checkIn)}. Now choose your check-out date`
              : `${shortDate(checkIn)} to ${shortDate(checkOut)}`}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Previous month"
            disabled={month <= firstMonth}
            onClick={() => setMonth(addMonths(month, -1))}
            className={MONTH_BUTTON}
          >
            <Icon name="chevronLeft" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={month >= lastMonth}
            onClick={() => setMonth(addMonths(month, 1))}
            className={MONTH_BUTTON}
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-10 md:grid-cols-2" onMouseLeave={() => setHovered(null)}>
        {renderMonth(month)}
        {renderMonth(addMonths(month, 1), "hidden md:block")}
      </div>

      {notice && (
        <Notice tone="danger" className="mt-4">
          {notice}
        </Notice>
      )}

      <div className="mt-6 flex min-h-11 flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-4 text-sm text-muted">
        {/* Small days that look like the ones above */}
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`${SAMPLE} bg-primary font-semibold text-on-ink`}>
            8
          </span>
          Your dates
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`${SAMPLE} bg-subtle line-through`}>
            8
          </span>
          Booked
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`${SAMPLE} border border-border pb-1 text-text`}>
            8
            <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-primary" />
          </span>
          Check-out only
        </span>
        {checkIn && (
          <button
            type="button"
            onClick={() => {
              setNotice("");
              onChange({ checkIn: null, checkOut: null });
            }}
            className="link -mr-2 ml-auto h-11 rounded-md px-2"
          >
            Clear dates
          </button>
        )}
      </div>
    </div>
  );
}
