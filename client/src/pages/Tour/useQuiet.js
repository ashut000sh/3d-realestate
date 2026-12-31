// Inside a tour the picture comes first: the bars fade away when nobody has moved the mouse, pressed
// a key or touched the screen for a moment, and come back at once when somebody does.
//   const quiet = useQuiet(inside);   <main data-quiet={quiet || undefined}>   bars: class "tour-ui"
// They stay while the mouse or the keyboard is on one of them. Screen readers never lose them.
import { useEffect, useState } from "react";

const REST_MS = 4000;
const EVENTS = ["pointermove", "pointerdown", "wheel", "keydown", "focusin"];

export function useQuiet(active) {
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    if (!active) return undefined;
    let timer = 0;
    const mouse = window.matchMedia("(hover: hover)").matches;
    const inUse = `.tour-ui :focus-visible${mouse ? ", .tour-ui :hover" : ""}`;

    function wait() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (document.querySelector(inUse)) wait();
        else setQuiet(true);
      }, REST_MS);
    }
    function wake(event) {
      // The walk holds the mouse: moving it means looking around, not looking for a button
      if (document.pointerLockElement && event.type !== "focusin") return;
      // Later, not now: drawing the bars at once would replace the tour's own key listener in the
      // middle of this key press, and the key would be lost
      setTimeout(() => setQuiet(false));
      wait();
    }

    wait();
    EVENTS.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    document.addEventListener("pointerlockchange", wake);
    return () => {
      clearTimeout(timer);
      EVENTS.forEach((name) => window.removeEventListener(name, wake));
      document.removeEventListener("pointerlockchange", wake);
      setQuiet(false);
    };
  }, [active]);

  return active && quiet;
}
