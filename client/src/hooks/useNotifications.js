// The logged-in user's notifications, for the bell in the navbar.
// Asks the server when the page changes, when the tab gets focus, and every POLL_SECONDS.
//   const { status, items, unread, markRead, markAllRead, retry } = useNotifications();
//   status: "loading" (no answer yet) | "failed" (never got one; retry() asks again) | "ready"
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { NOTIFICATIONS } from "@realestate/shared";
import { useAuth } from "./useAuth.jsx";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notifications.service.js";

const EMPTY = { userId: null, items: [], unread: 0 };
const NO_FAILURE = { userId: null };

// The navbar is rebuilt on every page change (App.jsx keys the page tree by URL), so keep the
// last answer here and start from it: the bell doesn't blink empty while it asks again.
let lastKnown = EMPTY;

export function useNotifications() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [state, setState] = useState(() => lastKnown);
  const [failure, setFailure] = useState(NO_FAILURE);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id ?? null;

  useEffect(() => {
    lastKnown = state;
  }, [state]);

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    const check = () =>
      getNotifications()
        .then((data) => {
          if (!cancelled) setState({ userId, items: data.notifications, unread: data.unread });
        })
        .catch(() => {
          if (!cancelled) setFailure({ userId }); // an earlier answer stays on screen
        });
    check();
    const timer = setInterval(check, NOTIFICATIONS.POLL_SECONDS * 1000);
    window.addEventListener("focus", check);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [userId, pathname, attempt]);

  const retry = useCallback(() => {
    setFailure(NO_FAILURE);
    setAttempt((n) => n + 1);
  }, []);

  // Updated on screen straight away; the next check corrects it if the server said no.
  const markRead = useCallback((id) => {
    setState((s) => {
      const target = s.items.find((n) => n.id === id);
      if (!target || target.read) return s;
      return {
        ...s,
        items: s.items.map((n) => (n.id === id ? { ...n, read: true } : n)),
        unread: Math.max(0, s.unread - 1),
      };
    });
    markNotificationRead(id).catch(() => {});
  }, []);

  const markAllRead = useCallback(() => {
    setState((s) => ({ ...s, items: s.items.map((n) => ({ ...n, read: true })), unread: 0 }));
    markAllNotificationsRead().catch(() => {});
  }, []);

  // After logout (or before the first answer) there's nothing to show
  const answered = userId !== null && state.userId === userId;
  const mine = answered ? state : EMPTY;
  const status = answered ? "ready" : failure.userId === userId ? "failed" : "loading";
  return { status, items: mine.items, unread: mine.unread, markRead, markAllRead, retry };
}
