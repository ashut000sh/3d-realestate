// Under a box for the code from an email: ask for a new code, at most once a minute.
// <ResendCode sentAt={sentAt} onResend={sendAgain} busy={busy} />     sentAt: Date.now() of the last one
import { useEffect, useState } from "react";
import { LIMITS } from "@realestate/shared";

export default function ResendCode({ sentAt, onResend, busy }) {
  const [now, setNow] = useState(() => Date.now());

  // Tick once a second for the countdown
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = LIMITS.OTP_RESEND_SECONDS - Math.max(0, Math.floor((now - sentAt) / 1000));
  return (
    <div className="border-t border-border pt-4 text-sm text-muted">
      <p>No email yet? Check your spam folder too.</p>
      {seconds > 0 ? (
        <p className="flex min-h-11 items-center">
          You can ask for a new code in
          <span className="ml-1 font-medium text-text tabular-nums">
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </span>
        </p>
      ) : (
        <button type="button" onClick={onResend} disabled={busy} className="link min-h-11">
          Send a new code
        </button>
      )}
      {import.meta.env.DEV && <p>During development the code is printed in the server terminal.</p>}
    </div>
  );
}
