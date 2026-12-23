// The row of tools at the bottom of the 3D tour, and the row of choices that can open above it.
// <TourToolbar choices={<TourChoices label="Go to a room" items={[...]} />}>
//   <ToolGroup> <Tool icon="walk" label="Walk" active={walking} onClick={...} /> </ToolGroup>
// </TourToolbar>
import Icon from "../../components/Icon.jsx";

const selected = (on) => (on ? "bg-primary-soft text-primary" : "enabled:hover:bg-subtle");

export default function TourToolbar({ choices, children }) {
  return (
    <nav
      aria-label="Tour tools"
      className="tour-panel absolute inset-x-0 bottom-0 z-20 animate-fade-in max-sm:rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-safe-b sm:inset-x-auto sm:bottom-edge-4 sm:left-1/2 sm:w-max sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2"
    >
      {choices}
      {/* On a 360px phone eight tools fill the row exactly, 44px or more each */}
      <div className="scroll-row flex overflow-x-auto py-1 sm:justify-center sm:p-1">
        {children}
      </div>
    </nav>
  );
}

// Tools that belong together, with a thin line between two groups
export function ToolGroup({ label, children }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-auto sm:flex-none sm:not-first:ml-1 sm:not-first:border-l sm:not-first:border-border sm:not-first:pl-1"
    >
      {children}
    </div>
  );
}

// label: the word under the icon ("Full"), more: the rest of it where there is room (" screen")
// name: what a screen reader says instead, title: shown when the mouse rests on it
export function Tool({ icon, label, more, name, active, shortcut, className = "", ...props }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={name}
      aria-keyshortcuts={shortcut}
      className={`flex h-13 min-w-11 flex-auto flex-col items-center justify-center gap-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:w-18 sm:flex-none ${selected(active)} ${className}`}
      {...props}
    >
      <Icon name={icon} />
      <span>
        {label}
        {more && <span className="max-sm:hidden">{more}</span>}
      </span>
    </button>
  );
}

// Levels, rooms or places to jump to
// items: [{ key, label, name, active, onClick }]
export function TourChoices({ label, items }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="scroll-row flex gap-1 overflow-x-auto border-b border-border p-1"
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          aria-pressed={item.active}
          aria-label={item.name}
          onClick={item.onClick}
          className={`h-9 shrink-0 rounded-md px-3 text-sm font-medium transition-colors -outline-offset-2 max-lg:h-11 ${selected(item.active)}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
