// Tabs that switch the content below them.
// <Tabs id="bookings" label="Bookings" value={tab} onChange={setTab}
//       items={[{ value: "made", label: "Bookings I made", count: 3 }]} />
// <div {...tabPanel("bookings", tab)}>...the content of the chosen tab...</div>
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
      // The line is a shadow inside the row, so that the chosen tab's line lies on top of it
      className={`scroll-row flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-border)] sm:gap-8 ${className}`}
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
            className={`flex h-12 shrink-0 items-center gap-2 border-b-2 px-1 font-medium whitespace-nowrap transition-colors -outline-offset-2 ${
              selected
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:border-control hover:text-text"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="text-sm font-normal text-muted tabular-nums">{item.count}</span>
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
