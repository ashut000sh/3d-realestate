// STILL-AVAILABLE service: asks sellers whether their home is still available, and takes the answer.
// Owns the availability_reminders table and listings.last_confirmed_at.
//
// Days since the last confirmation (STILL_AVAILABLE in shared/constants.js):
//   25  first reminder       30  second reminder       35  hidden from the search ("unconfirmed")
// Any answer changes the listing at once. "Still available" starts the days again from zero.
import jwt from "jsonwebtoken";
import {
  AVAILABILITY_ANSWER,
  LISTING_STATUS,
  MARKET_STATUSES,
  STILL_AVAILABLE,
} from "@realestate/shared";
import { query, transaction } from "../../config/db.js";
import { env } from "../../config/env.js";
import { httpError } from "../../middleware/errorHandler.js";
import { assertOwner } from "../listings/listings.service.js";
import * as notifications from "../notifications/notifications.service.js";

const { FIRST_REMINDER_DAYS, SECOND_REMINDER_DAYS, HIDE_DAYS, MIN_DAYS_BETWEEN, LINK_DAYS } =
  STILL_AVAILABLE;

// availability_reminders.stage -> the day it is due
const STAGE_DAYS = {
  first: FIRST_REMINDER_DAYS,
  second: SECOND_REMINDER_DAYS,
  hidden: HIDE_DAYS,
};

// ---- The check ---------------------------------------------------------------------------

// Sends every reminder that is due and hides what nobody confirmed. Returns how many of each.
// Safe to run at any time, twice, or on two servers at once: a reminder is only sent by the one
// who could write it into availability_reminders. If the server stops between writing and sending,
// that one email is lost rather than sent twice; the dashboard asks the same question.
export async function runAvailabilityCheck() {
  // The next step of every listing whose seller has to act. At most one step in one run.
  const { rows } = await query(
    `SELECT * FROM (
       SELECT l.id,
              CASE
                WHEN first.id IS NULL THEN 'first'
                WHEN second.id IS NULL THEN
                  CASE WHEN l.last_confirmed_at <= now() - make_interval(days => $3)
                        AND first.created_at <= now() - make_interval(days => $5) THEN 'second' END
                WHEN l.last_confirmed_at <= now() - make_interval(days => $4)
                 AND second.created_at <= now() - make_interval(days => $5) THEN 'hidden'
              END AS stage
         FROM listings l
         LEFT JOIN availability_reminders first ON first.listing_id = l.id
               AND first.confirmed_at = l.last_confirmed_at AND first.stage = 'first'
         LEFT JOIN availability_reminders second ON second.listing_id = l.id
               AND second.confirmed_at = l.last_confirmed_at AND second.stage = 'second'
        WHERE l.status = $1 AND NOT l.is_sample
          AND l.last_confirmed_at <= now() - make_interval(days => $2)
     ) due
     WHERE stage IS NOT NULL
     ORDER BY id`,
    [LISTING_STATUS.LIVE, FIRST_REMINDER_DAYS, SECOND_REMINDER_DAYS, HIDE_DAYS, MIN_DAYS_BETWEEN],
  );

  const sent = { first: 0, second: 0, hidden: 0 };
  for (const { id, stage } of rows) {
    try {
      if (await takeStep(id, stage)) sent[stage] += 1;
    } catch (err) {
      // One listing must not stop the others; the next check tries it again
      console.error(`availability check failed for listing ${id}:`, err);
    }
  }
  return sent;
}

async function takeStep(listingId, stage) {
  const step = await transaction(async (client) => {
    // Locked, so an answer given at this very moment is either seen here or comes afterwards
    const { rows } = await client.query(
      `SELECT id, title, type, seller_id,
              floor(extract(epoch FROM now() - last_confirmed_at) / 86400)::int AS days
         FROM listings
        WHERE id = $1 AND status = $2 AND last_confirmed_at <= now() - make_interval(days => $3)
          FOR UPDATE`,
      [listingId, LISTING_STATUS.LIVE, STAGE_DAYS[stage]],
    );
    if (rows.length === 0) return null;
    const reminder = await client.query(
      `INSERT INTO availability_reminders (listing_id, confirmed_at, stage, expires_at)
       SELECT id, last_confirmed_at, $2, now() + make_interval(days => $3)
         FROM listings WHERE id = $1
       ON CONFLICT DO NOTHING
       RETURNING id, expires_at`,
      [listingId, stage, LINK_DAYS],
    );
    if (reminder.rows.length === 0) return null; // already sent
    if (stage === "hidden") {
      await client.query("UPDATE listings SET status = $2 WHERE id = $1", [
        listingId,
        LISTING_STATUS.UNCONFIRMED,
      ]);
    }
    return { listing: rows[0], reminder: reminder.rows[0] };
  });
  if (!step) return false;

  const { listing, reminder } = step;
  const stepsLeft = stage === "first" ? 2 : 1;
  await notifications.onAvailabilityReminder({
    listing: {
      id: listing.id,
      title: listing.title,
      type: listing.type,
      sellerId: listing.seller_id,
    },
    stage,
    days: listing.days,
    daysLeft: Math.max(HIDE_DAYS - listing.days, stepsLeft * MIN_DAYS_BETWEEN),
    token: makeLinkToken({ id: reminder.id, expiresAt: reminder.expires_at }),
    expiresAt: reminder.expires_at,
  });
  return true;
}

// ---- The answer --------------------------------------------------------------------------

const NEW_STATUS = {
  [AVAILABILITY_ANSWER.AVAILABLE]: LISTING_STATUS.LIVE,
  [AVAILABILITY_ANSWER.CLOSED]: LISTING_STATUS.CLOSED,
  [AVAILABILITY_ANSWER.PAUSED]: LISTING_STATUS.PAUSED,
};

// Nothing is ever deleted: "available" brings a paused, closed or unconfirmed home back.
// What an admin hid stays hidden, and a draft first needs its scan.
async function applyAnswer(client, listingId, answer) {
  const { rows } = await client.query("SELECT status FROM listings WHERE id = $1 FOR UPDATE", [
    listingId,
  ]);
  if (rows[0].status === LISTING_STATUS.ARCHIVED) {
    throw httpError(409, "Our team hid this listing. Contact the Aawas team to bring it back");
  }
  if (!MARKET_STATUSES.includes(rows[0].status)) {
    throw httpError(409, "This listing is not live yet");
  }
  const updated = await client.query(
    `UPDATE listings
        SET status = $2,
            last_confirmed_at = CASE WHEN $3 THEN now() ELSE last_confirmed_at END
      WHERE id = $1
      RETURNING status, last_confirmed_at`,
    [listingId, NEW_STATUS[answer], answer === AVAILABILITY_ANSWER.AVAILABLE],
  );
  // The question is answered, so no link to it works any more, whichever way the answer came
  await client.query(
    "UPDATE availability_reminders SET used_at = now() WHERE listing_id = $1 AND used_at IS NULL",
    [listingId],
  );
  return {
    listingId,
    status: updated.rows[0].status,
    lastConfirmedAt: updated.rows[0].last_confirmed_at,
  };
}

// From the dashboard. Only the seller who owns the listing.
export async function answerAsOwner(listingId, sellerId, answer) {
  await assertOwner(listingId, sellerId);
  return transaction((client) => applyAnswer(client, listingId, answer));
}

// ---- The link in the email ---------------------------------------------------------------
// The token is signed (nobody can make one up), expires, and works once. It is only good for this
// one question: it holds no user id, so it can never be used to log in, and "audience" keeps a
// login token from being used here.

const LINK_AUDIENCE = "still-available";

export function makeLinkToken({ id, expiresAt }) {
  return jwt.sign({ reminder: id, exp: Math.floor(expiresAt.getTime() / 1000) }, env.JWT_SECRET, {
    audience: LINK_AUDIENCE,
  });
}

function readLinkToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET, { audience: LINK_AUDIENCE }).reminder;
  } catch (err) {
    if (err.name === "TokenExpiredError") throw httpError(410, "This link has expired");
    throw httpError(400, "This link is not complete or not valid");
  }
}

// A link is spent once the question was answered, by this link, another one or on the dashboard.
async function findOpenReminder(run, token, { lock = false } = {}) {
  const { rows } = await run(
    `SELECT r.id, r.listing_id, l.title, l.type, l.status,
            r.used_at IS NULL AS open
       FROM availability_reminders r
       JOIN listings l ON l.id = r.listing_id
      WHERE r.id = $1 ${lock ? "FOR UPDATE" : ""}`,
    [readLinkToken(token)],
  );
  if (rows.length === 0) throw httpError(400, "This link is not complete or not valid");
  if (!rows[0].open) throw httpError(410, "This question was already answered");
  return rows[0];
}

// What the page behind the link shows before anything is pressed. Reads only: email programs
// open links by themselves to scan them, and that must not change a listing.
export async function checkLink(token) {
  const { listing_id: id, title, type, status } = await findOpenReminder(query, token);
  return { listing: { id, title, type, status } };
}

export async function answerByLink(token, answer) {
  return transaction(async (client) => {
    const reminder = await findOpenReminder((sql, params) => client.query(sql, params), token, {
      lock: true, // pressed twice at once: the second one waits here and finds it answered
    });
    return applyAnswer(client, reminder.listing_id, answer);
  });
}
