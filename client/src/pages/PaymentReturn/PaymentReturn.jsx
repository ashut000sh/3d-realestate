// Screen:    PaymentReturn
// URL:       ROUTES.PAYMENT_RETURN  ("/payment/khalti" or "/payment/esewa")
// Job:       Khalti / eSewa send the guest back here after paying. We ask the server to check
//            the payment with the gateway (API.PAYMENTS.VERIFY) and show the result.
//            Logged-in users only.
import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { PAYMENT_PROVIDER } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Loader from "../../components/Loader.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { verifyPayment } from "../../services/payments.service.js";
import { prettyDay } from "../../utils/dates.js";
import { formatPrice } from "../../utils/formatPrice.js";

const NAME = { khalti: "Khalti", esewa: "eSewa" };

// What the gateway put in the URL. eSewa adds "?data=..." even when the URL already has a "?",
// so its data is read from the raw text rather than with URLSearchParams.
function readReturn(provider, search) {
  if (provider === PAYMENT_PROVIDER.KHALTI) {
    const params = new URLSearchParams(search);
    const pidx = params.get("pidx");
    return pidx ? { body: { provider, pidx } } : { failed: true };
  }
  if (provider === PAYMENT_PROVIDER.ESEWA) {
    const match = search.match(/[?&]data=([^&?]+)/);
    return match ? { body: { provider, data: decodeURIComponent(match[1]) } } : { failed: true };
  }
  return { unknown: true };
}

export default function PaymentReturn() {
  const { provider } = useParams();
  const { search } = useLocation();
  const [attempt, setAttempt] = useState(0); // "Check again" for pending payments
  const [state, setState] = useState({ key: null, result: null, booking: null, error: "" });
  const key = `${provider}${search}#${attempt}`;
  const parsed = readReturn(provider, search);
  usePageTitle("Payment");

  useEffect(() => {
    if (!parsed.body) return undefined;
    let cancelled = false;
    verifyPayment(parsed.body)
      .then((d) => !cancelled && setState({ key, result: d.result, booking: d.booking, error: "" }))
      .catch(
        (err) => !cancelled && setState({ key, result: null, booking: null, error: err.message }),
      );
    return () => {
      cancelled = true;
    };
    // parsed is rebuilt from key's parts on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const name = NAME[provider] ?? "the payment service";
  const loading = parsed.body && state.key !== key;
  if (loading) return <Loader label={`Checking your payment with ${name}...`} fullScreen />;

  const result = parsed.body ? state.result : "failed";
  const { booking } = state;

  const view =
    parsed.unknown || (parsed.body && state.error)
      ? {
          icon: "alert",
          tone: "bg-danger-soft text-danger",
          title: "We couldn't check this payment",
          text: parsed.unknown
            ? "This payment link isn't right."
            : `${state.error} If money left your wallet, it will show as paid in My bookings once ${name} confirms it.`,
        }
      : result === "paid"
        ? {
            icon: "check",
            tone: "bg-success-soft text-success",
            title: "Payment received",
            text: `Your stay is paid and locked in. The host has been told.`,
          }
        : result === "pending"
          ? {
              icon: "clock",
              tone: "bg-warning-soft text-warning",
              title: "Payment still processing",
              text: `${name} hasn't finished this payment yet. Check again in a minute.`,
            }
          : {
              icon: "x",
              tone: "bg-danger-soft text-danger",
              title: "Payment didn't go through",
              text: "No money was taken. You can try again from My bookings.",
            };

  return (
    <main className="page">
      <div className="card mx-auto max-w-xl animate-scale-in p-8 text-center sm:p-12">
        <span
          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${view.tone}`}
        >
          <Icon name={view.icon} className="h-10 w-10" strokeWidth={2.5} />
        </span>
        <h1 className="display mt-6 text-3xl text-ink">{view.title}</h1>
        <p className="mt-3 text-muted">{view.text}</p>

        {booking && (
          <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-sand/60 p-4 text-left">
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{booking.listing?.title}</p>
              <p className="text-sm text-muted">
                {prettyDay(booking.date)} → {prettyDay(booking.checkOut)}
              </p>
            </div>
            <p className="display text-xl whitespace-nowrap text-ink">
              {formatPrice(booking.totalPrice)}
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {result === "pending" && !state.error && (
            <Button onClick={() => setAttempt((n) => n + 1)}>
              <Icon name="rotate" className="h-4 w-4" /> Check again
            </Button>
          )}
          <Button to={ROUTES.MY_BOOKINGS} variant={result === "pending" ? "secondary" : "primary"}>
            Go to My bookings
          </Button>
        </div>
      </div>
    </main>
  );
}
