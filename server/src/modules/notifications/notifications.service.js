// NOTIFICATIONS service: the bell in the navbar, plus an email copy of each notification.
// Other modules call the "on..." helpers at the bottom after their own work is saved.
// Notifying NEVER fails the action that caused it: errors are logged and swallowed.
import {
  AVAILABILITY_ANSWER,
  BOOKING_KIND,
  CLOSED_LABEL,
  LISTING_TYPE,
  NOTIFICATION_KIND,
  NOTIFICATIONS,
  REPORT_REASON_LABEL,
  VIEWING_TIME,
} from "@realestate/shared";
import { query } from "../../config/db.js";
import { env } from "../../config/env.js";
import { httpError } from "../../middleware/errorHandler.js";
import { emailLayout, escapeHtml, sendMail } from "../../utils/mailer.js";

// Website paths the notifications open. Must match client/src/constants/routes.js.
const PATHS = {
  myBookings: "/bookings", // ROUTES.MY_BOOKINGS: what I booked
  sellerDesk: "/sell/scan-request?view=requests", // bookings on my homes + my scan visits
  myListings: "/sell/listings", // ROUTES.MY_LISTINGS
  listing: (id) => `/listings/${id}`, // ROUTES.LISTING
  chat: (id) => `/chat?c=${id}`, // ROUTES.CHAT, opened on one conversation
  account: "/account", // ROUTES.ACCOUNT (where emails are switched off)
  // ROUTES.STILL_AVAILABLE. The token stands after "#", which browsers never send to a server,
  // so it does not end up in anyone's log files.
  stillAvailable: (answer, token) => `/still-available?answer=${answer}#${token}`,
};

const COLUMNS = "id, kind, title, body, link, read_at, created_at";

function toNotification(row) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    link: row.link,
    read: row.read_at !== null,
    createdAt: row.created_at,
  };
}

// ---- What the API serves -----------------------------------------------------------------

// Newest first, plus how many are unread in total (the red number on the bell).
export async function listNotifications(userId) {
  const [list, unread] = await Promise.all([
    query(
      `SELECT ${COLUMNS} FROM notifications WHERE user_id = $1
        ORDER BY created_at DESC, id DESC LIMIT $2`,
      [userId, NOTIFICATIONS.LIST_SIZE],
    ),
    query("SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL", [
      userId,
    ]),
  ]);
  return { notifications: list.rows.map(toNotification), unread: unread.rows[0].n };
}

export async function markRead(userId, id) {
  const { rows } = await query(
    `UPDATE notifications SET read_at = COALESCE(read_at, now())
      WHERE id = $1 AND user_id = $2 RETURNING ${COLUMNS}`,
    [id, userId],
  );
  if (rows.length === 0) throw httpError(404, "Notification not found");
  return { notification: toNotification(rows[0]) };
}

export async function markAllRead(userId) {
  await query("UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL", [
    userId,
  ]);
  return { unread: 0 };
}

// ---- Sending -----------------------------------------------------------------------------

const BUTTON =
  "display:inline-block;padding:12px 20px;text-decoration:none;border-radius:12px;font-weight:bold;font-size:15px";
const MAIN_BUTTON = `${BUTTON};background:#ffb01f;border:1px solid #ffb01f;color:#08110f`;
const OTHER_BUTTON = `${BUTTON};background:#ffffff;border:1px solid #858278;color:#08110f`;

// The buttons of an email, the first one is the main one. link may be null: it then opens the
// home page. actions: [{ label, link }] in place of the one button.
const buttonsOf = ({ link, button = "Open Aawas", actions }) =>
  (actions ?? [{ label: button, link }]).map((action) => ({
    label: action.label,
    url: env.CLIENT_URL + (action.link ?? "/"),
  }));

// note: a line in small print under the buttons
function emailHtml({ title, body, note, ...content }) {
  const buttons = buttonsOf(content).map(
    ({ label, url }, i) =>
      `<p style="margin:0 0 12px"><a href="${escapeHtml(url)}" style="${i === 0 ? MAIN_BUTTON : OTHER_BUTTON}">${escapeHtml(label)}</a></p>`,
  );
  return emailLayout(`          <p style="margin:0 0 8px;font-size:17px;font-weight:bold">${escapeHtml(title)}</p>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.5;white-space:pre-line">${escapeHtml(body)}</p>
          ${buttons.join("\n          ")}
          <p style="margin:12px 0;font-size:13px;line-height:1.5;color:#55615d">${escapeHtml(note)}</p>
          <p style="margin:0;font-size:12px;color:#55615d">You get these emails because email notifications are on. <a href="${escapeHtml(env.CLIENT_URL + PATHS.account)}" style="color:#55615d">Turn them off in Account settings</a>.</p>`);
}

function emailText({ title, body, note, ...content }) {
  return [
    title,
    "",
    body,
    "",
    ...buttonsOf(content).map(({ label, url }) => `${label}: ${url}`),
    ...(note ? ["", note] : []),
    "",
    `Turn these emails off in Account settings: ${env.CLIENT_URL}${PATHS.account}`,
  ].join("\n");
}

// Emails the user if they have email notifications on. Never awaited by callers.
async function emailUser(userId, content) {
  const { rows } = await query("SELECT email, email_notifications FROM users WHERE id = $1", [
    userId,
  ]);
  const user = rows[0];
  if (!user?.email_notifications) return;
  if (env.NODE_ENV !== "production")
    console.log(`[NOTIFY email] ${user.email} -> ${content.title}`);
  await sendMail({
    to: user.email,
    subject: content.title,
    text: emailText(content),
    html: emailHtml(content),
  });
}

function emailInBackground(userId, content) {
  emailUser(userId, content).catch((err) => console.warn("notification email:", err.message));
}

// Saves a bell notification and emails a copy. Never throws.
// email: what only the email has, { actions, note } (see emailHtml)
export async function notify(userId, kind, { title, body, link, email }) {
  try {
    await query(
      "INSERT INTO notifications (user_id, kind, title, body, link) VALUES ($1, $2, $3, $4, $5)",
      [userId, kind, title, body, link],
    );
    emailInBackground(userId, { title, body, link, ...email });
  } catch (err) {
    console.error("notify failed:", err);
  }
}

// ---- One helper per event ----------------------------------------------------------------

// "12 Jan 2027" from a "2027-01-12" date. Dates only, so the server's time zone can't matter.
function day(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// "12 Jan 2027, 10:00 am" for a moment in time, shown in Nepal time (the app is for Nepal)
function dateTime(value) {
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kathmandu",
  });
}

const PART_OF_DAY = {
  [VIEWING_TIME.MORNING]: " in the morning",
  [VIEWING_TIME.MIDDAY]: " around midday",
  [VIEWING_TIME.AFTERNOON]: " in the afternoon",
};

function bookingWhen(booking) {
  return booking.kind === BOOKING_KIND.STAY
    ? `a stay from ${day(booking.date)} to ${day(booking.checkOut)}`
    : `a viewing on ${day(booking.date)}${PART_OF_DAY[booking.viewingTime] ?? ""}`;
}

// booking: the Booking returned by the bookings service
export function onBookingRequested(sellerId, booking) {
  return notify(sellerId, NOTIFICATION_KIND.BOOKING_REQUESTED, {
    title: `New booking request: ${booking.listing.title}`,
    body: `${booking.userFullName} requested ${bookingWhen(booking)}. Please confirm or decline.`,
    link: PATHS.sellerDesk,
  });
}

const BOOKING_ANSWER = {
  confirmed: [NOTIFICATION_KIND.BOOKING_CONFIRMED, "confirmed"],
  declined: [NOTIFICATION_KIND.BOOKING_DECLINED, "declined"],
};

const rupees = (amount) => `Rs. ${Number(amount).toLocaleString("en-IN")}`;

// The owner confirmed or declined: tell the person who booked.
// A confirmed stay still has to be paid, so say so.
export function onBookingAnswered(booking) {
  const [kind, word] = BOOKING_ANSWER[booking.status];
  const payNow =
    booking.status === "confirmed" && booking.paymentStatus === "unpaid"
      ? ` Pay ${rupees(booking.totalPrice)} with Khalti or eSewa to secure your stay.`
      : "";
  return notify(booking.userId, kind, {
    title: `Booking ${word}: ${booking.listing.title}`,
    body: `The owner ${word} your request for ${bookingWhen(booking)}.${payNow}`,
    link: PATHS.myBookings,
  });
}

const PROVIDER_NAME = { khalti: "Khalti", esewa: "eSewa" };

// The guest paid for a stay: tell the host
export function onBookingPaid(sellerId, booking, provider) {
  return notify(sellerId, NOTIFICATION_KIND.BOOKING_PAID, {
    title: `Stay paid: ${booking.listing.title}`,
    body: `${booking.userFullName} paid ${rupees(booking.totalPrice)} with ${PROVIDER_NAME[provider]} for ${bookingWhen(booking)}.`,
    link: PATHS.sellerDesk,
  });
}

// Admin sent the money back for a cancelled stay: tell the guest
export function onRefundSent(booking) {
  return notify(booking.userId, NOTIFICATION_KIND.REFUND_SENT, {
    title: `Refund sent: ${booking.listing.title}`,
    body: `We have refunded ${rupees(booking.totalPrice)} for your cancelled stay. It may take a few days to appear in your wallet.`,
    link: PATHS.myBookings,
  });
}

// The person who booked cancelled: tell the owner
export function onBookingCancelled(sellerId, booking) {
  return notify(sellerId, NOTIFICATION_KIND.BOOKING_CANCELLED, {
    title: `Booking cancelled: ${booking.listing.title}`,
    body: `${booking.userFullName} cancelled ${bookingWhen(booking)}.`,
    link: PATHS.sellerDesk,
  });
}

// scanRequest: the ScanRequest returned by the scans service, after the change
export function onScanStatusChanged(scanRequest, { rescheduled = false } = {}) {
  const t = scanRequest.listingTitle;
  const content = {
    scheduled: {
      kind: NOTIFICATION_KIND.SCAN_SCHEDULED,
      title: rescheduled ? `3D scan moved: ${t}` : `3D scan booked: ${t}`,
      body: `Our team will visit to scan your home on ${dateTime(scanRequest.scheduledFor)}.`,
    },
    scanned: {
      kind: NOTIFICATION_KIND.SCAN_SCANNED,
      title: `Your home was scanned: ${t}`,
      body: "We are creating the 3D tour now. Your listing will go live as soon as it is ready.",
    },
    cancelled: {
      kind: NOTIFICATION_KIND.SCAN_CANCELLED,
      title: `3D scan cancelled: ${t}`,
      body: "The scan request was cancelled. You can request a new scan at any time.",
    },
  }[scanRequest.status];
  if (!content) return Promise.resolve();
  return notify(scanRequest.sellerId, content.kind, {
    title: content.title,
    body: content.body,
    link: PATHS.sellerDesk,
  });
}

// live: false when the listing stays out of the search, because it is paused, closed or hidden
export function onTourPublished(scanRequest, live) {
  return notify(scanRequest.sellerId, NOTIFICATION_KIND.TOUR_PUBLISHED, {
    title: live
      ? `Your 3D tour is live: ${scanRequest.listingTitle}`
      : `Your 3D tour is ready: ${scanRequest.listingTitle}`,
    body: live
      ? "Your listing is now live with its 3D tour. Buyers can now explore it in 3D."
      : "The tour has been added to your listing. The listing is not shown in search yet.",
    link: PATHS.listing(scanRequest.listingId),
  });
}

export function onSellerVerified(sellerId) {
  return notify(sellerId, NOTIFICATION_KIND.SELLER_VERIFIED, {
    title: "You are now a verified seller",
    body: "Your listings now show the Verified seller badge.",
    link: PATHS.myListings,
  });
}

// An admin hid a listing after reports. listing: { id, title, sellerId }
export function onListingHidden(listing, reason) {
  return notify(listing.sellerId, NOTIFICATION_KIND.LISTING_HIDDEN, {
    title: `Listing hidden: ${listing.title}`,
    body: `Our team hid this listing after buyers reported it (${REPORT_REASON_LABEL[reason]}). It is no longer visible to buyers. If you think this is a mistake, please contact the Aawas team.`,
    link: PATHS.myListings,
  });
}

// Tells the person who reported what happened. hidden: true if the listing was taken down.
export function onReportResolved(reporterId, listing, hidden) {
  return notify(reporterId, NOTIFICATION_KIND.REPORT_RESOLVED, {
    title: `Thanks for your report: ${listing.title}`,
    body: hidden
      ? "We reviewed your report and hid the listing. Thank you for helping to keep Aawas safe."
      : "We reviewed the listing and found that it follows our rules. Thank you for letting us know.",
    link: hidden ? null : PATHS.listing(listing.id),
  });
}

// A new home went live that matches one of the person's saved searches.
// listing: { id, title, type, price, district }
export function onSavedSearchMatch(userId, searchName, listing) {
  const per = { [LISTING_TYPE.RENT]: " a month", [LISTING_TYPE.SHORT_STAY]: " a night" };
  return notify(userId, NOTIFICATION_KIND.SAVED_SEARCH_MATCH, {
    title: `New home for "${searchName}": ${listing.title}`,
    body: `${listing.title} in ${listing.district}, ${rupees(listing.price)}${per[listing.type] ?? ""}, just went live and matches your saved search. Turn these alerts off on your Saved page.`,
    link: PATHS.listing(listing.id),
  });
}

// Asks the seller whether a home is still available, or says that it left the search.
// stage: "first" | "second" | "hidden". days: since the last confirmation.
// token: signed, for the buttons in the email (still-available.service.js). It is only in the email:
// the bell opens the dashboard, where the seller is logged in and gets the same question.
export function onAvailabilityReminder({ listing, stage, days, daysLeft, token, expiresAt }) {
  const hidden = stage === "hidden";
  const title = {
    first: `Still available? ${listing.title}`,
    second: `Second reminder: is ${listing.title} still available?`,
    hidden: `No longer shown in search: ${listing.title}`,
  }[stage];
  const body = hidden
    ? `You last confirmed this home ${days} days ago, so it is no longer shown in search. Nothing has been deleted. If it is still available, you can restore it with one click.`
    : `You last confirmed this home ${days} days ago. Is it still available? Without a confirmation, it will be removed from search in ${daysLeft} days. Nothing will be deleted.`;
  const answer = (label, value) => ({ label, link: PATHS.stillAvailable(value, token) });
  return notify(
    listing.sellerId,
    hidden ? NOTIFICATION_KIND.LISTING_UNCONFIRMED : NOTIFICATION_KIND.AVAILABILITY_REMINDER,
    {
      title,
      body,
      link: PATHS.myListings,
      email: {
        actions: [
          answer("Still available", AVAILABILITY_ANSWER.AVAILABLE),
          answer(CLOSED_LABEL[listing.type], AVAILABILITY_ANSWER.CLOSED),
          answer("Pause", AVAILABILITY_ANSWER.PAUSED),
        ],
        note: `Each button opens a page where you confirm your answer. You can answer once, until ${dateTime(expiresAt)}. After that, use My listings on Aawas.`,
      },
    },
  );
}

// ---- Chat messages: email only (the Messages link already has its own unread badge) -------
//
// Emails the other person about a new message, but only when:
//   - they don't have the Chat page open (recipientInChat: the Chat page joins the socket room
//     of every conversation, so they'd see it there), and
//   - it is the first message they haven't read from this sender (one email per batch), and
//   - they haven't read this chat in the last MESSAGE_EMAIL_IDLE_MINUTES.
// message: the saved Message. Never throws.
export async function onChatMessage(message, recipientId, recipientInChat) {
  if (recipientInChat) return;
  try {
    const { rows } = await query(
      `SELECT
         (SELECT full_name FROM users WHERE id = $2) AS sender_name,
         (SELECT l.title FROM conversations c JOIN listings l ON l.id = c.listing_id
           WHERE c.id = $1) AS listing_title,
         EXISTS (SELECT 1 FROM messages m
                  WHERE m.conversation_id = $1 AND m.sender_id = $2 AND m.read_at IS NULL
                    AND m.id < $3) AS already_waiting,
         EXISTS (SELECT 1 FROM messages m
                  WHERE m.conversation_id = $1 AND m.sender_id <> $4
                    AND m.read_at > now() - make_interval(mins => $5)) AS read_recently`,
      [
        message.conversationId,
        message.senderId,
        message.id,
        recipientId,
        NOTIFICATIONS.MESSAGE_EMAIL_IDLE_MINUTES,
      ],
    );
    const info = rows[0];
    if (info.already_waiting || info.read_recently) return;
    const preview = message.body.length > 300 ? `${message.body.slice(0, 300)}…` : message.body;
    emailInBackground(recipientId, {
      title: `New message from ${info.sender_name} about ${info.listing_title}`,
      body: preview,
      link: PATHS.chat(message.conversationId),
    });
  } catch (err) {
    console.error("chat email failed:", err);
  }
}
