// Putting the website on the phone or computer like an app (client/public/manifest.webmanifest).
//   const way = useInstall();   "ask"   = the browser can do it now: installApp()
//                               "steps" = an iPhone or iPad: Safari has no button, so we show the way
//                               null    = installed already, or this browser cannot
// Imported by main.jsx, because the browser makes its offer before the first page is drawn.
import { useSyncExternalStore } from "react";

let offer = null; // the browser's offer (Chrome, Edge, Android)
let done = false;
const listeners = new Set();
const tell = () => listeners.forEach((listener) => listener());

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault(); // no bar of the browser over the page: our own button asks
  offer = event;
  tell();
});
window.addEventListener("appinstalled", () => {
  offer = null;
  done = true;
  tell();
});

const isApp = () =>
  window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isApple = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); // an iPad calls itself a Mac

function way() {
  if (done || isApp()) return null;
  if (offer) return "ask";
  return isApple() ? "steps" : null;
}

// Opens the browser's own question. An offer works once: if it was refused, the browser makes a new one
export async function installApp() {
  const asked = offer;
  try {
    await asked?.prompt();
    await asked?.userChoice;
    offer = null;
  } catch {
    // the browser did not want to ask now: the button stays
  }
  tell();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const useInstall = () => useSyncExternalStore(subscribe, way);

// Keeps the parts of the website that never change, and a page for "no connection" (client/public/sw.js).
// Not while developing: there every file changes.
export function startOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
