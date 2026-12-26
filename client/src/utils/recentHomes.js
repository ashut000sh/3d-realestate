// The homes somebody looked at last, the newest first. Only their numbers are kept, only in this browser;
// what they look like now comes from the API (pages/Home/RecentHomes.jsx). Logging out forgets them.
//   rememberHome(7);  recentHomes() -> [7, 3];  forgetHomes();
import { LIMITS } from "@realestate/shared";

const KEY = "recent-homes";

export function recentHomes() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(ids) ? ids.filter(Number.isInteger).slice(0, LIMITS.RECENT_HOMES) : [];
  } catch {
    return []; // nothing kept, or no storage in this window
  }
}

export function rememberHome(id) {
  const ids = [id, ...recentHomes().filter((other) => other !== id)];
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, LIMITS.RECENT_HOMES)));
  } catch {
    // a private window without storage: then there is no list
  }
}

export function forgetHomes() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing was kept
  }
}
