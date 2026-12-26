// What every pop-up window needs: the keyboard goes into it and stays there, Escape closes it, the
// page behind doesn't scroll, and afterwards the keyboard is back where it was.
//   const ref = useModal(onClose);     <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1}>
import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function useModal(onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose; // always the newest one, without starting over
  }, [onClose]);

  useEffect(() => {
    const box = ref.current;
    const before = document.activeElement;
    const visible = () => [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent);
    // Something inside may already have taken the focus (autoFocus)
    if (!box.contains(before)) box.focus({ preventScroll: true });

    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = visible();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const at = document.activeElement;
      const [first, last] = [items[0], items[items.length - 1]];
      if (event.shiftKey && (at === first || at === box || !box.contains(at))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (at === last || !box.contains(at))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (before instanceof HTMLElement && before.isConnected)
        before.focus({ preventScroll: true });
    };
  }, []);

  return ref;
}
