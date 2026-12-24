// Closes a drop-down menu when the user is done with it: a click or the Tab key outside it, or
// Escape, which also puts the keyboard back on the button that opened it.
//   const ref = useDismiss(open, close);
//   <div ref={ref}>  <button aria-expanded={open}>...</button>  {open && <Panel />}  </div>
import { useEffect, useRef } from "react";

export function useDismiss(open, onClose) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => !ref.current?.contains(event.target) && onClose();
    const escape = (event) => {
      if (event.key !== "Escape") return;
      ref.current?.querySelector('[aria-expanded="true"]')?.focus();
      onClose();
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onClose]);

  return ref;
}
