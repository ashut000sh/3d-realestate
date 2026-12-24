// The words for "Is this home still available?", the same in the dashboard and behind the email link.
import { AVAILABILITY_ANSWER, CLOSED_LABEL, STILL_AVAILABLE } from "@realestate/shared";

// The three answers for a home of this type: [{ value, label, hint }]
export const availabilityAnswers = (type) => [
  {
    value: AVAILABILITY_ANSWER.AVAILABLE,
    label: "Still available",
    hint: `Buyers find it in the search. We ask again in ${STILL_AVAILABLE.FIRST_REMINDER_DAYS} days.`,
  },
  {
    value: AVAILABILITY_ANSWER.CLOSED,
    label: CLOSED_LABEL[type],
    hint: "It leaves the search and takes no more bookings.",
  },
  {
    value: AVAILABILITY_ANSWER.PAUSED,
    label: "Pause",
    hint: "It leaves the search until you show it again.",
  },
];

// What to say once the answer is saved: { title, text }
export function answerSaved(answer, type) {
  return {
    [AVAILABILITY_ANSWER.AVAILABLE]: {
      title: "Confirmed as available",
      text: "Buyers find this home in the search, with the day you confirmed it.",
    },
    [AVAILABILITY_ANSWER.CLOSED]: {
      title: `Marked as ${CLOSED_LABEL[type].toLowerCase()}`,
      text: "This home has left the search. Nothing was deleted: you can show it again in My listings.",
    },
    [AVAILABILITY_ANSWER.PAUSED]: {
      title: "Listing paused",
      text: "This home has left the search. You can show it again in My listings at any time.",
    },
  }[answer];
}
