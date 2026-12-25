// A part of a page with a heading, on a white card.
// <Panel title="Activity per week" text="The last 8 weeks" action={<Button ...>}>...</Panel>
// flush: the content is a table or a list with lines and runs to the card's edges.
// aside: on computers the heading stands beside the content (settings).
import { useId } from "react";

export default function Panel({
  title,
  text,
  action,
  flush = false,
  aside = false,
  className = "",
  children,
}) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={`min-w-0 rounded-card bg-surface shadow-soft ring-1 ring-ink/5 ${flush ? "overflow-hidden" : "p-5 sm:p-7"} ${
        aside ? "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10" : ""
      } ${className}`}
    >
      <div
        className={`flex flex-wrap items-start justify-between gap-x-6 gap-y-3 ${flush ? "p-5 pb-4 sm:px-7 sm:pt-6" : ""}`}
      >
        <div className="min-w-0">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            {title}
          </h2>
          {text && <p className="mt-1 text-sm text-muted">{text}</p>}
        </div>
        {action}
      </div>
      <div className={aside ? "max-lg:mt-6" : flush ? "border-t border-border" : "mt-6"}>
        {children}
      </div>
    </section>
  );
}
