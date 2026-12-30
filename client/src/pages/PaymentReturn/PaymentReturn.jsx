// Screen:    PaymentReturn
// URL:       ROUTES.PAYMENT_RETURN  ("/payment/khalti" or "/payment/esewa")
// Job:       Khalti / eSewa send the guest back here after paying. We ask the server to check
//            the payment with the gateway (API.PAYMENTS.VERIFY) and show the result.
//            Logged-in users only.
import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { PAYMENT_PROVIDER } from "@realestate/shared";
import BookingFacts from "../../components/BookingFacts.jsx";
import Button from "../../components/Button.jsx";
import Loader from "../../components/Loader.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { verifyPayment } from "../../services/payments.service.js";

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
  if (loading) return <Loader label={`Checking your payment with ${name}`} fullScreen />;

  const result = parsed.body ? state.result : "failed";
  const pending = result === "pending" && !state.error;

  let view;
  if (parsed.unknown || state.error) {
    view = {
      icon: "alert",
      tone: "danger",
      title: "This payment could not be checked",
      text: parsed.unknown
        ? "This payment link is not valid. Open My bookings to see the status of your payment."
        : `${state.error} If your wallet was charged, the stay will be shown as paid in My bookings once ${name} confirms it.`,
    };
  } else if (result === "paid") {
    view = {
      icon: "check",
      tone: "success",
      title: "Payment received",
      text: "Your stay has been paid. The seller has been notified.",
    };
  } else if (pending) {
    view = {
      icon: "clock",
      tone: "warning",
      title: "Payment not finished yet",
      text: `${name} is still processing this payment. Please check again in a minute.`,
    };
  } else {
    view = {
      icon: "alert",
      tone: "danger",
      title: "The payment was not completed",
      text: "You have not been charged. You can try again from My bookings.",
    };
  }

  return (
    <main className="page">
      <ResultCard
        {...view}
        actions={
          <>
            {pending && <Button onClick={() => setAttempt((n) => n + 1)}>Check again</Button>}
            <Button to={ROUTES.MY_BOOKINGS} variant={pending ? "secondary" : "primary"}>
              Go to My bookings
            </Button>
          </>
        }
      >
        {state.booking && <BookingFacts booking={state.booking} />}
      </ResultCard>
    </main>
  );
}
