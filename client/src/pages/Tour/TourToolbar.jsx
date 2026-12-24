// The row of tools at the bottom of the 3D tour, and the row of choices that can open above it.
// Phones: the whole width, a word under each icon. Computers: one slim bar; the ways to look have
// their word beside the icon, the other tools show it when the mouse or the keyboard is on them.
// <TourToolbar choices={<TourChoices label="Go to a room" items={[...]} />}>
//   <ToolGroup> <Tool icon="walk" label="Walk" active={walking} onClick={...} /> </ToolGroup>
// </TourToolbar>
import { useEffect, useRef } from "react";
import Icon from "../../components/Icon.jsx";

const selected = (on) => (on ? "bg-primary-soft text-primary" : "enabled:hover:bg-subtle");

export default function TourToolbar({ choices, children }) {
  const bar = useRef(null);

  // Its height, for what stands on top of it on a phone (Joystick.jsx)
  useEffect(() => {
    const { parentElement } = bar.current;
    const tell = () =>
      parentElement.style.setProperty("--tour-tools", `${bar.current?.offsetHeight ?? 0}px`);
    const watcher = new ResizeObserver(tell);
    watcher.observe(bar.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <nav
      ref={bar}
      aria-label="Tour tools"
      className="tour-ui tour-panel absolute inset-x-0 bottom-0 z-20 animate-fade-in max-sm:rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-safe-b sm:inset-x-auto sm:bottom-edge-4 sm:left-1/2 sm:w-max sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2"
    >
      {choices}
      {/* On a 360px phone eight tools fill the row exactly, 44px or more each */}
      <div className="scroll-row flex overflow-x-auto py-1 sm:justify-center sm:p-1 md:overflow-visible">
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
// small: on computers only the icon
export function Tool({
  icon,
  label,
  more,
  name,
  title,
  active,
  shortcut,
  small,
  className = "",
  ...props
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={name}
      aria-keyshortcuts={shortcut}
      className={`group/tool relative flex h-13 min-w-11 flex-auto flex-col items-center justify-center gap-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:text-control sm:w-18 sm:flex-none md:h-11 md:flex-row md:gap-2 md:text-sm ${
        small ? "md:w-11" : "md:w-auto md:px-4"
      } ${selected(active)} ${className}`}
      {...props}
    >
      <Icon name={icon} />
      <span className={small ? "md:hidden" : ""}>
        {label}
        {more && <span className="max-sm:hidden">{more}</span>}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 rounded-sm bg-ink px-3 py-2 text-sm font-normal text-white opacity-0 transition-opacity group-hover/tool:opacity-100 group-focus-visible/tool:opacity-100 max-md:hidden"
      >
        {title ?? name ?? label}
      </span>
    </button>
  );
}

// Levels, rooms or places to jump to
// items: [{ key, label, name, active, onClick }]. even: a few choices that share the whole width
export function TourChoices({ label, items, even = false }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`scroll-row flex gap-1 overflow-x-auto border-b border-border p-1 ${even ? "*:flex-1" : ""}`}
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
