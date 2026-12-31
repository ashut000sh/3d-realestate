// Pop-up to edit a listing's details (PATCH /api/listings/:id). Only what changed is sent.
// <EditListingDialog listing={listing} onClose={...} onSaved={(listing) => ...} />
import { useState } from "react";
import Button from "../../components/Button.jsx";
import Dialog, { DialogActions } from "../../components/Dialog.jsx";
import Notice from "../../components/Notice.jsx";
import PropertyFields from "../../components/PropertyFields.jsx";
import { updateListing } from "../../services/listings.service.js";
import { focusFirstError } from "../../utils/focusFirstError.js";
import { changedFields, checkProperty, propertyToForm } from "../../utils/propertyForm.js";

export default function EditListingDialog({ listing, onClose, onSaved }) {
  const [before] = useState(() => propertyToForm(listing));
  const [form, setForm] = useState(before);
  const [checked, setChecked] = useState(false); // from the first try on, errors follow the typing
  const errors = checked ? checkProperty(form) : {};
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setChecked(true);
    if (Object.keys(checkProperty(form)).length > 0) return focusFirstError(event.currentTarget);

    const changes = changedFields(form, before);
    if (Object.keys(changes).length === 0) return onClose();
    setBusy(true);
    setError("");
    try {
      onSaved(await updateListing(listing.id, changes));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Edit details" onClose={onClose} wide>
      <form onSubmit={handleSubmit} noValidate>
        <PropertyFields form={form} errors={errors} onChange={setForm} />
        {error && (
          <Notice tone="danger" className="mt-4">
            {error}
          </Notice>
        )}
        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Save changes
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
