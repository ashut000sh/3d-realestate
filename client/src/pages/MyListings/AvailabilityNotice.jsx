// Under a listing: "Is it still available?" from day 25 on, or why it left the search, with the
// answers as buttons. Shows nothing while there is nothing to answer.
// onAnswer(answer) saves it. busy: the answer being saved, or "".
import {
  AVAILABILITY_ANSWER,
  CLOSED_LABEL,
  LISTING_STATUS,
  STILL_AVAILABLE,
} from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Notice from "../../components/Notice.jsx";
import { momentDay } from "../../utils/dates.js";

export default function AvailabilityNotice({ item, busy, onAnswer, className = "" }) {
  const hidden = item.status === LISTING_STATUS.UNCONFIRMED;
  if (!hidden && !item.hidesAt) return null;

  const button = (answer, label, variant) => (
    <Button
      size="sm"
      variant={variant}
      onClick={() => onAnswer(answer)}
      loading={busy === answer}
      disabled={Boolean(busy)}
    >
      {label}
    </Button>
  );
  return (
    <Notice
      tone="warning"
      title={hidden ? "This home is not shown in search" : "Is this home still available?"}
      className={className}
      action={
        <div className="flex flex-wrap gap-2 max-sm:w-full">
          {button(
            AVAILABILITY_ANSWER.AVAILABLE,
            hidden ? "Show it again" : "Still available",
            "secondary",
          )}
          {button(AVAILABILITY_ANSWER.CLOSED, CLOSED_LABEL[item.type], "ghost")}
          {button(AVAILABILITY_ANSWER.PAUSED, "Pause", "ghost")}
        </div>
      }
    >
      {hidden
        ? `It was not confirmed for ${STILL_AVAILABLE.HIDE_DAYS} days. Nothing was deleted. Is it still available?`
        : `You last confirmed it on ${momentDay(item.lastConfirmedAt)}. Without a confirmation, it will be removed from search on ${momentDay(item.hidesAt)}.`}
    </Notice>
  );
}
