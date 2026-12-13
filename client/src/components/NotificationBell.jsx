// Bell in the navbar: booking, scan and verification updates for the logged-in user.
// Clicking one marks it read and opens the page it is about.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { NOTIFICATION_KIND } from "@realestate/shared";
import { useNotifications } from "../hooks/useNotifications.js";
import Icon from "./Icon.jsx";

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

export default function NotificationBell() {
  const { items, unread, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  // Close when clicking anywhere else, or on Escape
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => !ref.current?.contains(event.target) && setOpen(false);
    const escape = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function openOne(notification) {
    markRead(notification.id);
    setOpen(false);
    if (notification.link) navigate(notification.link);
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-sand hover:text-ink"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Icon name="bell" className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {/* Phones: full width under the navbar. Laptops: drops down from the bell. */}
      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-4 top-16 origin-top animate-scale-in overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-lift)] md:absolute md:inset-x-auto md:top-auto md:right-0 md:mt-2 md:w-96 md:origin-top-right"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-semibold">Notifications</p>
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="text-sm font-medium text-primary hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <Icon name="bell" className="mx-auto mb-2 h-8 w-8 text-muted" />
              <p className="font-medium">No notifications yet</p>
              <p className="mt-1 text-sm text-muted">
                Booking and 3D scan updates will show up here.
              </p>
            </div>
          ) : (
            <ul className="max-h-[min(28rem,70vh)] divide-y divide-border overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => openOne(n)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-sand ${
                      n.read ? "" : "bg-accent-soft/40"
                    }`}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sand text-accent-dark">
                      <Icon name={KIND_ICON[n.kind] ?? "info"} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${n.read ? "" : "font-semibold"}`}>
                        {n.title}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted">{n.body}</span>
                      <span className="mt-1 block text-xs text-muted">{timeAgo(n.createdAt)}</span>
                    </span>
                    {!n.read && (
                      <span
                        className="mt-2 h-2 w-2 shrink-0 rounded-full bg-danger"
                        aria-label="Unread"
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
