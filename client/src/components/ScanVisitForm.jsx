// Asks our team to visit and scan a property (POST /api/scan-requests): which day, and notes.
// <ScanVisitForm listing={listing} onRequested={...} cancelLabel="Go back" onCancel={close} />
import { useState } from "react";
import { requestScan } from "../services/scans.service.js";
import { localToday } from "../utils/dates.js";
import { focusFirstError } from "../utils/focusFirstError.js";
import Button from "./Button.jsx";
import { DialogActions } from "./Dialog.jsx";
import Input, { Textarea } from "./Input.jsx";
import Notice from "./Notice.jsx";

export default function ScanVisitForm({ listing, onRequested, cancelLabel, onCancel }) {
  const [preferredDate, setPreferredDate] = useState(() => localToday(3));
  const [notes, setNotes] = useState("");
  const [dateError, setDateError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!preferredDate || preferredDate < localToday()) {
      setDateError("Choose today or a later day");
      return focusFirstError(event.currentTarget);
    }
    setBusy(true);
    setError("");
    try {
      onRequested(
        await requestScan({ listingId: listing.id, preferredDate, notes: notes.trim() || null }),
      );
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p>
        Our team visits <span className="font-semibold">{listing.title}</span>, scans it and makes
        the 3D tour. The listing goes live after that. We call you first to agree on the time.
      </p>
      <Input
        label="Which day suits you?"
        name="preferredDate"
        type="date"
        min={localToday()}
        value={preferredDate}
        onChange={(event) => {
          setPreferredDate(event.target.value);
          setDateError("");
        }}
        error={dateError}
        className="sm:max-w-60"
      />
      <Textarea
        label="Notes for the visit"
        optional
        hint="For example the best time, a gate code, or who opens the door."
        name="notes"
        rows={3}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <DialogActions>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button type="submit" loading={busy}>
          Request the scan
        </Button>
      </DialogActions>
    </form>
  );
}
