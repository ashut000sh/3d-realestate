// Number of unread chat messages for the logged-in user, for the badge on "Messages".
// Asks the server when the page changes, when the tab gets focus, and every 30 seconds.
//   const unread = useUnreadCount();
// While the Messages page is open, its list is newer than the server's answer. So that page
//   - says the number itself:           showUnreadCount(3)
//   - hears about new conversations:    useEffect(() => onConversationsChecked((items) => ...), []);
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "./useAuth.jsx";
import { getConversations } from "../services/chat.service.js";

const EVERY_MS = 30_000;
const COUNT_EVENT = "unread-count";
const CHECKED_EVENT = "conversations-checked";

export const showUnreadCount = (count) =>
  window.dispatchEvent(new CustomEvent(COUNT_EVENT, { detail: count }));

// Calls listener(conversations) after every check. Returns an unsubscribe.
export function onConversationsChecked(listener) {
  const onEvent = (event) => listener(event.detail);
  window.addEventListener(CHECKED_EVENT, onEvent);
  return () => window.removeEventListener(CHECKED_EVENT, onEvent);
}

export const countUnread = (conversations) =>
  conversations.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);

export function useUnreadCount() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [state, setState] = useState({ userId: null, count: 0 });
  const userId = user?.id ?? null;
  const pageCounts = pathname === ROUTES.CHAT;

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    const show = (event) => setState({ userId, count: event.detail });
    const check = () =>
      getConversations()
        .then((items) => {
          if (cancelled) return;
          if (!pageCounts) setState({ userId, count: countUnread(items) });
          window.dispatchEvent(new CustomEvent(CHECKED_EVENT, { detail: items }));
        })
        .catch(() => {}); // the badge just stays as it was
    check();
    const timer = setInterval(check, EVERY_MS);
    window.addEventListener("focus", check);
    window.addEventListener(COUNT_EVENT, show);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener(COUNT_EVENT, show);
    };
  }, [userId, pathname, pageCounts]);

  // After logout (or before the first answer) there's nothing unread
  return userId && state.userId === userId ? state.count : 0;
}
