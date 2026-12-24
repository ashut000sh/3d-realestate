// Pop-up to pause a listing, mark it as sold or rented, or confirm that it is still available.
// <AvailabilityDialog listing={MyListing} onClose={...} onSaved={(answer) => ...} />
import { useState } from "react";
import { AVAILABILITY_ANSWER, LISTING_STATUS } from "@realestate/shared";
import AvailabilityChoice from "../../components/AvailabilityChoice.jsx";
import Button from "../../components/Button.jsx";
import Dialog, { DialogActions } from "../../components/Dialog.jsx";
import Notice from "../../components/Notice.jsx";
import { answerAvailability } from "../../services/still-available.service.js";

const ANSWER_NOW = {
  [LISTING_STATUS.PAUSED]: AVAILABILITY_ANSWER.PAUSED,
  [LISTING_STATUS.CLOSED]: AVAILABILITY_ANSWER.CLOSED,
};

export default function AvailabilityDialog({ listing, onClose, onSaved }) {
  const [answer, setAnswer] = useState(ANSWER_NOW[listing.status] ?? AVAILABILITY_ANSWER.AVAILABLE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await answerAvailability(listing.id, answer);
      onSaved(answer);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Is this home still available?" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <p className="mb-5 font-semibold">{listing.title}</p>
        <AvailabilityChoice type={listing.type} value={answer} onChange={setAnswer} />
        {error && (
          <Notice tone="danger" className="mt-4">
            {error}
          </Notice>
        )}
        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Go back
          </Button>
          <Button type="submit" loading={busy}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
