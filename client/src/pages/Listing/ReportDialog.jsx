// "Report this listing" pop-up: pick a reason, add details, send. Logged-in users only.
// <ReportDialog listing={listing} onClose={...} onSent={() => ...} />
import { useState } from "react";
import { REPORT_REASON, REPORT_REASON_LABEL, REPORTS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import { Radio } from "../../components/Choice.jsx";
import Dialog, { DialogActions } from "../../components/Dialog.jsx";
import Icon from "../../components/Icon.jsx";
import { Textarea } from "../../components/Input.jsx";
import Notice from "../../components/Notice.jsx";
import { reportListing } from "../../services/reports.service.js";

const REASONS = Object.values(REPORT_REASON);

export default function ReportDialog({ listing, onClose, onSent }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState({}); // { reason, details, form }
  const [busy, setBusy] = useState(false);
  const needsDetails = reason === REPORT_REASON.OTHER;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!reason) return setErrors({ reason: "Choose a reason" });
    if (needsDetails && !details.trim()) {
      return setErrors({ details: "Describe what is wrong with this listing" });
    }
    setBusy(true);
    setErrors({});
    try {
      await reportListing(listing.id, { reason, details: details.trim() || undefined });
      onSent();
    } catch (err) {
      setErrors({ form: err.message });
      setBusy(false);
    }
  }

  return (
    <Dialog title="Report this listing" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <p>
          Our team reviews every report about <strong>{listing.title}</strong>. The seller does not
          see who sent it.
        </p>

        <fieldset aria-describedby={errors.reason ? "reason-note" : undefined}>
          <legend className="label">What is the problem?</legend>
          <div className="space-y-2">
            {REASONS.map((value) => (
              <Radio
                key={value}
                name="reason"
                value={value}
                label={REPORT_REASON_LABEL[value]}
                checked={reason === value}
                onChange={() => {
                  setReason(value);
                  setErrors({});
                }}
              />
            ))}
          </div>
          {errors.reason && (
            <p id="reason-note" role="alert" className="mt-2 flex gap-2 text-sm text-danger">
              <Icon name="alert" className="mt-0.5 h-4 w-4" /> {errors.reason}
            </p>
          )}
        </fieldset>

        <Textarea
          label="Details"
          name="details"
          optional={!needsDetails}
          rows={3}
          maxLength={REPORTS.DETAILS_MAX_LENGTH}
          value={details}
          onChange={(e) => {
            setDetails(e.target.value);
            setErrors({});
          }}
          hint="For example: the house was sold last month"
          error={errors.details}
        />

        {errors.form && <Notice tone="danger">{errors.form}</Notice>}

        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Send report
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
