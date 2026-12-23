// White box with a heading. flush: the content reaches the edges (tables, lists with lines).
// <Panel title="Booking requests" text="Viewings and stays on your homes" flush><Table ... /></Panel>
import { useId } from "react";

export default function Panel({ title, text, action, flush = false, className = "", children }) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={`overflow-hidden rounded-card border border-border bg-surface ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 py-5 sm:px-6">
        <div className="min-w-0">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            {title}
          </h2>
          {text && <p className="mt-1 text-sm text-muted">{text}</p>}
        </div>
        {action}
      </div>
      <div className={flush ? "border-t border-border" : "px-4 pb-4 sm:px-6 sm:pb-6"}>
        {children}
      </div>
    </section>
  );
}
