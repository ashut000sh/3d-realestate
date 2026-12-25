// "Pay for your stay": choose Khalti or eSewa, then the browser goes to that site to pay.
// It comes back to ROUTES.PAYMENT_RETURN, which checks the payment with the server.
// <PayDialog booking={booking} onClose={...} />
import { useState } from "react";
import { PAYMENT_PROVIDER } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import { Radio } from "../../components/Choice.jsx";
import Dialog, { DialogActions } from "../../components/Dialog.jsx";
import Notice from "../../components/Notice.jsx";
import { goToGateway, startPayment } from "../../services/payments.service.js";
import { bookingWords } from "../../utils/bookingWords.js";
import { formatPrice } from "../../utils/formatPrice.js";

const PROVIDERS = [
  {
    value: PAYMENT_PROVIDER.KHALTI,
    name: "Khalti",
    hint: "Khalti wallet, mobile banking or cards",
  },
  { value: PAYMENT_PROVIDER.ESEWA, name: "eSewa", hint: "Your eSewa wallet" },
];

export default function PayDialog({ booking, onClose }) {
  const [provider, setProvider] = useState(PAYMENT_PROVIDER.KHALTI);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { name } = PROVIDERS.find((option) => option.value === provider);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      goToGateway(await startPayment(booking.id, provider)); // leaves this page: stay busy
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Pay for your stay" onClose={busy ? () => {} : onClose}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center justify-between gap-4 rounded-card bg-background p-5">
          <div className="min-w-0">
            <p className="font-semibold">{booking.listing.title}</p>
            <p className="text-muted">{bookingWords(booking).when}</p>
          </div>
          <p className="text-2xl font-semibold tracking-tight whitespace-nowrap tabular-nums">
            {formatPrice(booking.totalPrice)}
          </p>
        </div>
        <fieldset>
          <legend className="label">Pay with</legend>
          <div className="grid gap-2">
            {PROVIDERS.map((option) => (
              <Radio
                key={option.value}
                name="provider"
                value={option.value}
                label={option.name}
                hint={option.hint}
                checked={provider === option.value}
                onChange={() => setProvider(option.value)}
              />
            ))}
          </div>
        </fieldset>
        <p className="text-sm text-muted">
          You pay on the {name} website and then come back here. Aawas never sees your PIN or
          password. If you cancel a paid stay, the money is sent back to you.
        </p>
        {error && <Notice tone="danger">{error}</Notice>}
        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Go back
          </Button>
          <Button type="submit" loading={busy}>
            {busy ? `Opening ${name}` : `Pay with ${name}`}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
