// What is happening now, at the top of a tour: the room you are in and how to move.
// <TourStatus title="Kitchen" hint="Stop 3 of 12">buttons (optional)</TourStatus>
// stay: does not fade away with the other bars (useQuiet.js), because its buttons are needed
export default function TourStatus({ title, hint, stay = false, children }) {
  return (
    <div
      className={`${stay ? "" : "tour-ui"} tour-panel absolute top-18 left-1/2 z-20 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 animate-fade-in items-center gap-1 sm:top-22 ${children ? "p-1.5 pl-5" : "px-5 py-1.5"}`}
    >
      <p role="status" className="min-w-0 py-1 pr-2">
        <span className="block truncate text-sm font-semibold">{title}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </p>
      {children}
    </div>
  );
}
