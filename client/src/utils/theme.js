// Light or dark. The choice stays in this browser; index.html sets it before the first picture, so
// that nothing flashes. The colours: [data-theme="dark"] in styles/index.css.
//   const dark = useDark();   switchTheme(button);   the new colours open like a circle from the button
import { useSyncExternalStore } from "react";

const KEY = "theme";
const DARK = "dark";
const root = document.documentElement;
const listeners = new Set();

const isDark = () => root.dataset.theme === DARK;

function apply(dark) {
  if (dark) root.dataset.theme = DARK;
  else delete root.dataset.theme;
  try {
    if (dark) localStorage.setItem(KEY, DARK);
    else localStorage.removeItem(KEY);
  } catch {
    // a private window without storage: the choice lasts until the page is closed
  }
  listeners.forEach((listener) => listener());
}

export function switchTheme(button) {
  const dark = !isDark();
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || !document.startViewTransition) return apply(dark);
  const { left, top, width, height } = button.getBoundingClientRect();
  root.style.setProperty("--switch-x", `${left + width / 2}px`);
  root.style.setProperty("--switch-y", `${top + height / 2}px`);
  root.dataset.switching = "";
  const { finished } = document.startViewTransition(() => apply(dark));
  return finished.finally(() => delete root.dataset.switching);
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const useDark = () => useSyncExternalStore(subscribe, isDark);
