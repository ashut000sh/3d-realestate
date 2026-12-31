// "Back" to the page the visitor really came from, with its filters and its place on the page.
// The browser doesn't tell which pages stand in its history, so this tab writes it down itself:
// trail[n] = the page at place n (React Router numbers the places, history.state.idx).
//   useTrail()                                             once, in App.jsx
//   const { came, link } = useGoBack(ROUTES.SEARCH, (path) => path === "/listings/7");
//   <Link {...link}>{came ? "Back" : "Explore"}</Link>     jumps over the pages the function names
//   <Link {...useBackTo("/listings/7")}>Back to the listing</Link>
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../constants/routes.js";

const KEY = "aawas:trail";
// Nobody wants to go back to these: the way to them ends with the page behind the login
const PASSING = [ROUTES.SPLASH, ROUTES.LOGIN, ROUTES.SIGNUP, ROUTES.OTP, ROUTES.FORGOT_PASSWORD];

const here = () => window.history.state?.idx ?? 0;
const pathOf = (page) => page.split("?")[0];
// With Ctrl, Shift or the middle button a link opens in a new tab: that stays the browser's work
const plain = (event) =>
  event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

function readTrail() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) ?? [];
  } catch {
    return []; // storage blocked: "Back" leads to the usual page
  }
}

export function useTrail() {
  const { pathname, search, key } = useLocation();
  useEffect(() => {
    // What stood behind this place is gone once a link is pressed, just as in the browser
    const trail = readTrail().slice(0, here());
    trail[here()] = pathname + search;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(trail));
    } catch {
      // storage blocked
    }
  }, [pathname, search, key]);
}

// usual: where the link leads when the visitor came from outside, for example with a shared link
export function useGoBack(usual, isSame = () => false) {
  const navigate = useNavigate();
  useLocation(); // looks again on every new page
  const trail = readTrail();
  let at = here() - 1;
  while (
    at >= 0 &&
    !(trail[at] && !PASSING.includes(pathOf(trail[at])) && !isSame(pathOf(trail[at])))
  )
    at--;
  if (at < 0) return { came: false, link: { to: usual } };
  const onClick = (event) => {
    if (!plain(event)) return;
    event.preventDefault();
    navigate(at - here());
  };
  return { came: true, link: { to: trail[at], onClick } };
}

// To one page: a step back if it is the page before, so that it doesn't stand in the history twice
export function useBackTo(to) {
  const navigate = useNavigate();
  return {
    to,
    replace: true,
    onClick(event) {
      const before = readTrail()[here() - 1];
      if (!plain(event) || !before || pathOf(before) !== to) return;
      event.preventDefault();
      navigate(-1);
    },
  };
}
