// Asks before a seller gets or loses the "Verified seller" badge.
// <VerifySellerDialog person={user} onClose={...} onDone={(result) => ...} />
// person.sellerVerifiedAt set = take the badge away; not set = give it.
import { useState } from "react";
import Button from "../../components/Button.jsx";
import Dialog, { DialogActions } from "../../components/Dialog.jsx";
import Notice from "../../components/Notice.jsx";
import { unverifySeller, verifySeller } from "../../services/admin.service.js";

export default function VerifySellerDialog({ person, onClose, onDone }) {
  const removing = Boolean(person.sellerVerifiedAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setBusy(true);
    setError("");
    try {
      onDone(removing ? await unverifySeller(person.id) : await verifySeller(person.id));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title={removing ? "Remove the badge?" : "Verify this seller?"} onClose={onClose}>
      <div className="space-y-4">
        <div>
          <p className="font-semibold">{person.fullName}</p>
          <p className="text-muted">{person.email}</p>
        </div>
        {removing ? (
          <p>
            “Verified seller” is removed from the listings and conversations of this seller
            immediately. Do this if their documents were incorrect or are out of date.
          </p>
        ) : (
          <>
            <p>Only continue if a member of our team has checked these documents in person:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Citizenship certificate, with the same name as this account</li>
              <li>Lalpurja (land ownership certificate) for the properties they list</li>
            </ul>
            <p>Buyers will then see “Verified seller” on their listings and in conversations.</p>
          </>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
      <DialogActions>
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Go back
        </Button>
        <Button variant={removing ? "danger" : "primary"} onClick={handleConfirm} loading={busy}>
          {removing ? "Remove the badge" : "Verify seller"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
