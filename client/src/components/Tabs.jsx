// Tabs that switch the content below them.
// <Tabs id="bookings" label="Bookings" value={tab} onChange={setTab}
//       items={[{ value: "made", label: "Bookings I made", count: 3 }]} />
// <div {...tabPanel("bookings", tab)}>...the content of the chosen tab...</div>
// The chosen one is a white tile on a soft ground.
// Phones: a row that is too long runs to the edge of the screen, so that it is clear it goes on.
// Keyboard: Tab reaches the chosen tab, the left and right arrows move to the next one.
export default function Tabs({ id, label, value, onChange, items, className = "" }) {
  function handleKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const at = items.findIndex((item) => item.value === value);
    const next = items[(at + step + items.length) % items.length];
    onChange(next.value);
    document.getElementById(`${id}-tab-${next.value}`)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={`scroll-row flex max-w-full gap-1 overflow-x-auto rounded-md bg-ink/6 p-1 sm:w-fit ${className}`}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            id={`${id}-tab-${item.value}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={`flex h-11 shrink-0 grow items-center justify-center gap-2 rounded-sm px-4 font-medium whitespace-nowrap transition focus-visible:-outline-offset-2 ${
              selected
                ? "bg-surface text-ink shadow-soft"
                : "text-muted hover:bg-surface/60 hover:text-text"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={`min-w-6 rounded-full px-1.5 text-center text-sm font-semibold tabular-nums ${
                  selected ? "bg-primary-soft text-primary" : "bg-ink/6 text-muted"
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const tabPanel = (id, value) => ({
  id: `${id}-panel`,
  role: "tabpanel",
  "aria-labelledby": `${id}-tab-${value}`,
});
