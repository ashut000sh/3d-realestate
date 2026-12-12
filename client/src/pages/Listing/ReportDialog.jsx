// "Report this listing" pop-up: pick a reason, add details, send. Logged-in users only.
// <ReportDialog listing={listing} onClose={...} onSent={() => ...} />
import { useState } from "react";
import { REPORT_REASON, REPORT_REASON_LABEL, REPORTS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Dialog from "../../components/Dialog.jsx";
import Icon from "../../components/Icon.jsx";
import { reportListing } from "../../services/reports.service.js";

const REASONS = Object.values(REPORT_REASON);

export default function ReportDialog({ listing, onClose, onSent }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const needsDetails = reason === REPORT_REASON.OTHER;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!reason) return setError("Choose a reason");
    if (needsDetails && !details.trim()) return setError("Tell us what's wrong with this listing");
    setBusy(true);
    setError("");
    try {
      await reportListing(listing.id, { reason, details: details.trim() || undefined });
      onSent();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Report this listing" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <p className="text-sm text-muted">
          Tell us what's wrong with <strong className="text-ink">{listing.title}</strong>. Our team
          checks every report. The seller won't see who reported it.
        </p>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold text-ink">What's the problem?</legend>
          {REASONS.map((value) => (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                reason === value
                  ? "border-primary bg-primary-soft/50 text-ink"
                  : "border-border hover:bg-sand/60"
              }`}
            >
              <input
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => {
                  setReason(value);
                  setError("");
                }}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              {REPORT_REASON_LABEL[value]}
            </label>
          ))}
        </fieldset>

        <label className="block">
          <span className="text-sm font-semibold text-ink">
            Details {needsDetails ? "" : <span className="font-normal text-muted">(optional)</span>}
          </span>
          <textarea
            name="details"
            rows={3}
            maxLength={REPORTS.DETAILS_MAX_LENGTH}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              setError("");
            }}
            placeholder="For example: the house was sold last month"
            className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        {error && (
          <p
            className="flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <Icon name="alert" className="h-4 w-4 shrink-0" /> {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={busy}>
            <Icon name="flag" className="h-4 w-4" /> Send report
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
