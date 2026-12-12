// "Pay for your stay": choose Khalti or eSewa, then the browser goes to that site to pay.
// It comes back to ROUTES.PAYMENT_RETURN, which checks the payment with the server.
// <PayDialog booking={booking} onClose={...} />
import { useState } from "react";
import { PAYMENT_PROVIDER } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Dialog from "../../components/Dialog.jsx";
import Icon from "../../components/Icon.jsx";
import { goToGateway, startPayment } from "../../services/payments.service.js";
import { prettyDay } from "../../utils/dates.js";
import { formatPrice } from "../../utils/formatPrice.js";

const OPTIONS = [
  {
    provider: PAYMENT_PROVIDER.KHALTI,
    name: "Khalti",
    text: "Khalti wallet, mobile banking or cards",
    colour: "bg-[#5c2d91] text-white",
  },
  {
    provider: PAYMENT_PROVIDER.ESEWA,
    name: "eSewa",
    text: "Pay from your eSewa wallet",
    colour: "bg-[#60bb46] text-white",
  },
];

export default function PayDialog({ booking, onClose }) {
  const [choice, setChoice] = useState(PAYMENT_PROVIDER.KHALTI);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handlePay() {
    setBusy(true);
    setError("");
    try {
      goToGateway(await startPayment(booking.id, choice));
      // The page is leaving; keep the button busy
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const chosen = OPTIONS.find((o) => o.provider === choice);

  return (
    <Dialog title="Pay for your stay" onClose={busy ? () => {} : onClose}>
      <div className="space-y-5">
        <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-sand/60 p-4">
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{booking.listing?.title}</p>
            <p className="text-sm text-muted">
              {prettyDay(booking.date)} → {prettyDay(booking.checkOut)}
            </p>
          </div>
          <p className="display text-2xl whitespace-nowrap text-ink">
            {formatPrice(booking.totalPrice)}
          </p>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold text-ink">Pay with</legend>
          {OPTIONS.map((option) => (
            <label
              key={option.provider}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                choice === option.provider
                  ? "border-primary bg-primary-soft/50"
                  : "border-border hover:bg-sand/60"
              }`}
            >
              <input
                type="radio"
                name="provider"
                value={option.provider}
                checked={choice === option.provider}
                onChange={() => setChoice(option.provider)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span
                className={`flex h-9 w-16 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${option.colour}`}
              >
                {option.name}
              </span>
              <span className="text-sm text-muted">{option.text}</span>
            </label>
          ))}
        </fieldset>

        {error && (
          <p
            className="flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <Icon name="alert" className="h-4 w-4 shrink-0" /> {error}
          </p>
        )}

        <Button size="lg" className="w-full" onClick={handlePay} loading={busy}>
          {busy
            ? `Opening ${chosen.name}...`
            : `Pay ${formatPrice(booking.totalPrice)} with ${chosen.name}`}
        </Button>
        <p className="flex items-start gap-2 text-xs text-muted">
          <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" /> You pay on {chosen.name}'s own
          secure page, then come back here. Aawas never sees your PIN or password. If you cancel a
          paid stay, the money is sent back to you.
        </p>
      </div>
    </Dialog>
  );
}
