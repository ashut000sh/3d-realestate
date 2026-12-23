// A part of a page with a heading, under a hairline.
// <Panel title="Activity per week" text="The last 8 weeks" action={<Button ...>}>...</Panel>
// flush: the content is a table or a list with lines and gets a white frame.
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
      className={`min-w-0 ${flush ? "" : "border-t border-border pt-8"} ${
        aside ? "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12" : ""
      } ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            {title}
          </h2>
          {text && <p className="mt-1 text-sm text-muted">{text}</p>}
        </div>
        {action}
      </div>
      <div
        className={`${aside ? "max-lg:mt-6" : flush ? "mt-4" : "mt-6"} ${
          flush ? "overflow-hidden rounded-card border border-border bg-surface" : ""
        }`}
      >
        {children}
      </div>
    </section>
  );
}
