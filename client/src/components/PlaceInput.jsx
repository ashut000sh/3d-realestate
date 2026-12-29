// "Where" in the search bar, with suggestions while typing: districts, areas and homes. Nothing typed
// yet: the districts. Arrow keys move through the list, Enter takes the marked line, Escape closes it.
// <PlaceInput value={words} onChange={setWords} onPick={(suggestion) => ...} up />
//   suggestion: docs/API.md -> LISTINGS.SUGGEST; up: the list opens upwards (not on phones)
import { useEffect, useId, useRef, useState } from "react";
import { suggestPlaces } from "../services/listings.service.js";
import Icon from "./Icon.jsx";

const WAIT_MS = 140; // after the last key
const homes = (count) => `${count} ${count === 1 ? "home" : "homes"}`;

export default function PlaceInput({ value, onChange, onPick, up = false }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [marked, setMarked] = useState(-1);
  const id = useId();
  const fieldRef = useRef(null);
  const shown = open && items.length > 0;

  // Answers that come after the next key are forgotten
  useEffect(() => {
    if (!open) return undefined;
    let late = false;
    const keep = (found) => {
      if (late) return;
      setItems(found);
      setMarked(-1);
    };
    const timer = setTimeout(
      () => suggestPlaces(value).then(keep, () => keep([])),
      value ? WAIT_MS : 0,
    );
    return () => {
      late = true;
      clearTimeout(timer);
    };
  }, [open, value]);

  // Touch screens: the keyboard takes the lower half, so the field and its list go to the top
  function makeRoom() {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fieldRef.current.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }

  function take(item) {
    setOpen(false);
    onChange(item.kind === "area" ? item.label : "");
    onPick(item);
  }

  function handleKeyDown(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setOpen(true);
      // One place more than there are lines: the words as typed
      const places = items.length + 1;
      setMarked((at) => ((at + 1 + step + places) % places) - 1);
    } else if (event.key === "Enter" && shown && marked >= 0) {
      event.preventDefault();
      take(items[marked]);
    } else if (event.key === "Enter" || event.key === "Tab") {
      setOpen(false);
    } else if (event.key === "Escape" && shown) {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className="min-w-0 flex-1 xl:relative">
      <label
        ref={fieldRef}
        className="scroll-mt-28 flex h-16 items-center gap-3 rounded-card px-4 transition-colors hover:bg-background has-focus-visible:bg-background xl:px-5"
      >
        <Icon name="search" className="h-5 w-5 shrink-0 text-muted xl:hidden" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted">Where</span>
          <input
            name="words"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={shown}
            aria-controls={shown ? id : undefined}
            aria-activedescendant={shown && marked >= 0 ? `${id}-${marked}` : undefined}
            value={value}
            onChange={(event) => {
              setOpen(true);
              onChange(event.target.value);
            }}
            onFocus={makeRoom}
            onClick={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={handleKeyDown}
            placeholder="Area or title"
            autoComplete="off"
            maxLength={100}
            className="block w-full bg-transparent font-semibold outline-none placeholder:font-medium placeholder:text-muted"
          />
        </span>
      </label>
      {shown && (
        <div
          className={`scroll-round absolute inset-x-0 z-30 max-h-96 animate-rise overflow-y-auto rounded-hero bg-surface p-2 text-text shadow-lift ring-1 ring-ink/8 max-xl:top-[calc(100%+0.5rem)] xl:right-auto xl:w-[26rem] ${
            up ? "xl:bottom-[calc(100%+1.25rem)]" : "xl:top-[calc(100%+1rem)]"
          }`}
        >
          <ul id={id} role="listbox" aria-label="Suggestions">
            {items.map((item, i) => (
              <li
                key={`${item.kind}-${item.id ?? item.label}`}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === marked}
                // The field keeps the focus, so that its list does not close before the click counts
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setMarked(i)}
                onClick={() => take(item)}
                className="flex min-h-13 cursor-pointer items-center gap-3 rounded-card px-3 aria-selected:bg-background"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-primary-soft">
                  <Icon name={item.kind === "home" ? "home" : "pin"} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
                <span className="shrink-0 text-sm text-muted tabular-nums">
                  {item.kind === "home" ? item.district : homes(item.total)}
                </span>
              </li>
            ))}
          </ul>
          {!value.trim() && (
            <p className="mx-3 mt-2 border-t border-border py-3 text-sm text-muted">
              You can also type “3 bedroom house in Lalitpur”.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
