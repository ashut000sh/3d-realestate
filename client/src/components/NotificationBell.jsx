// Bell in the navbar: booking, scan and verification updates for the logged-in user.
// Clicking one marks it read and opens the page it is about.
import { useCallback, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { NOTIFICATION_KIND } from "@realestate/shared";
import { useDismiss } from "../hooks/useDismiss.js";
import { useNotifications } from "../hooks/useNotifications.js";
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";
import Loader from "./Loader.jsx";

const KIND_ICON = {
  [NOTIFICATION_KIND.BOOKING_REQUESTED]: "calendar",
  [NOTIFICATION_KIND.BOOKING_CONFIRMED]: "check",
  [NOTIFICATION_KIND.BOOKING_DECLINED]: "x",
  [NOTIFICATION_KIND.BOOKING_CANCELLED]: "x",
  [NOTIFICATION_KIND.SCAN_SCHEDULED]: "scan",
  [NOTIFICATION_KIND.SCAN_SCANNED]: "camera",
  [NOTIFICATION_KIND.SCAN_CANCELLED]: "x",
  [NOTIFICATION_KIND.TOUR_PUBLISHED]: "cube",
  [NOTIFICATION_KIND.SELLER_VERIFIED]: "shield",
  [NOTIFICATION_KIND.LISTING_HIDDEN]: "alert",
  [NOTIFICATION_KIND.REPORT_RESOLVED]: "flag",
  [NOTIFICATION_KIND.SAVED_SEARCH_MATCH]: "search",
  [NOTIFICATION_KIND.AVAILABILITY_REMINDER]: "clock",
  [NOTIFICATION_KIND.LISTING_UNCONFIRMED]: "alert",
};

// "just now", "5 min ago", "3 h ago", "2 days ago", then the date
function timeAgo(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? "yesterday" : `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// What the panel shows when there is no list: loading, failed or empty
function PanelMessage({ status, onRetry }) {
  if (status === "loading") {
    return (
      <div className="flex justify-center px-6 py-8">
        <Loader label="Loading notifications" />
      </div>
    );
  }
  const failed = status === "failed";
  return (
    <div className="px-6 py-8 text-center">
      <p className="font-medium">
        {failed ? "Notifications could not be loaded" : "No notifications yet"}
      </p>
      <p className="mt-1 text-sm text-muted">
        {failed
          ? "Please check your connection and try again."
          : "Booking and 3D scan updates appear here."}
      </p>
      {failed && (
        <Button variant="secondary" onClick={onRetry} className="mt-4">
          Try again
        </Button>
      )}
    </div>
  );
}

export default function NotificationBell() {
  const { status, items, unread, markRead, markAllRead, retry } = useNotifications();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);
  const panelId = useId();
  const navigate = useNavigate();

  function openOne(notification) {
    markRead(notification.id);
    close();
    if (notification.link) navigate(notification.link);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:text-primary"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        <Icon name="bell" className="h-6 w-6" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-white tabular-nums ring-2 ring-surface">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {/* Phones: full width under the navbar. Laptops: drops down from the bell. */}
      {open && (
        <section
          id={panelId}
          aria-label="Notifications"
          className="fixed inset-x-4 top-[calc(var(--spacing-header)+0.5rem)] animate-fade-in overflow-hidden rounded-card border border-border bg-surface shadow-lift md:absolute md:inset-x-auto md:top-full md:right-0 md:mt-4.5 md:w-96"
        >
          <div className="flex h-12 items-center justify-between border-b border-border px-4">
            <h2 className="font-semibold">Notifications</h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="-mr-2 h-11 rounded-md px-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <PanelMessage status={status} onRetry={retry} />
          ) : (
            <ul className="max-h-[min(28rem,70vh)] divide-y divide-border overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openOne(n)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition-colors -outline-offset-2 hover:bg-subtle ${
                      n.read ? "" : "bg-primary-soft"
                    }`}
                  >
                    <Icon
                      name={KIND_ICON[n.kind] ?? "info"}
                      className="mt-0.5 h-5 w-5 text-muted"
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block ${n.read ? "" : "font-semibold"}`}>{n.title}</span>
                      <span className="mt-0.5 block text-sm text-muted">{n.body}</span>
                      <span className="mt-1 block text-xs text-muted">{timeAgo(n.createdAt)}</span>
                    </span>
                    {!n.read && <span className="sr-only">Unread</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
