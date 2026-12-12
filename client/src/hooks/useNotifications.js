// The logged-in user's notifications, for the bell in the navbar.
// Asks the server when the page changes, when the tab gets focus, and every POLL_SECONDS.
//   const { items, unread, markRead, markAllRead } = useNotifications();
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

// The navbar is rebuilt on every page change (App.jsx keys the page tree by URL), so keep the
// last answer here and start from it: the bell doesn't blink empty while it asks again.
let lastKnown = EMPTY;

export function useNotifications() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [state, setState] = useState(() => lastKnown);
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
        .catch(() => {}); // the bell just stays as it was
    check();
    const timer = setInterval(check, NOTIFICATIONS.POLL_SECONDS * 1000);
    window.addEventListener("focus", check);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [userId, pathname]);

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
  const mine = userId && state.userId === userId ? state : EMPTY;
  return { items: mine.items, unread: mine.unread, markRead, markAllRead };
}
