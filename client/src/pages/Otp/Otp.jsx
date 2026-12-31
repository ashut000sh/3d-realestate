// Screen:    Otp
// URL:       ROUTES.OTP  ("/verify")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 3 Sign Up / Role
// Job:       6-digit OTP input + resend timer. Calls AUTH.VERIFY_OTP / AUTH.RESEND_OTP.
import { useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { LIMITS, ROLES } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Notice from "../../components/Notice.jsx";
import ResendCode from "../../components/ResendCode.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import AuthLayout, { AuthDone } from "../../layouts/AuthLayout.jsx";
import { resendOtp } from "../../services/auth.service.js";
import {
  clearPendingVerification,
  readPendingVerification,
  savePendingVerification,
} from "./pendingVerification.js";

const LENGTH = LIMITS.OTP_LENGTH;
const emptyDigits = () => Array(LENGTH).fill("");

export default function Otp() {
  const { finishSignup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(() => location.state ?? readPendingVerification());

  const [digits, setDigits] = useState(emptyDigits);
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [done, setDone] = useState(false);
  const [sentAt, setSentAt] = useState(() => Date.now()); // the first code was just sent
  const [resending, setResending] = useState(false);
  const [resentNote, setResentNote] = useState("");
  const inputs = useRef([]);

  usePageTitle("Confirm your email");

  if (!pending?.userId) return <Navigate to={ROUTES.SIGNUP} replace />;

  const code = digits.join("");

  async function verify(value) {
    setVerifying(true);
    setError("");
    try {
      const user = await finishSignup(pending.userId, value);
      clearPendingVerification();
      setDone(true);
      const home = user.role === ROLES.ADMIN ? ROUTES.ADMIN : ROUTES.HOME;
      setTimeout(() => navigate(pending.next ?? home, { replace: true }), 900);
    } catch (err) {
      setError(
        err.status === 409 ? "This account is already confirmed. Please log in." : err.message,
      );
      setDigits(emptyDigits());
      inputs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  }

  function setDigitsAndMaybeSubmit(next) {
    setDigits(next);
    if (next.every(Boolean)) verify(next.join(""));
  }

  function handleChange(index, value) {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    // Typing or pasting several digits fills the following boxes too
    const next = [...digits];
    [...clean].slice(0, LENGTH - index).forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    const focusAt = Math.min(index + clean.length, LENGTH - 1);
    inputs.current[focusAt]?.focus();
    setDigitsAndMaybeSubmit(next);
  }

  function handleKeyDown(index, event) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  }

  async function handleResend() {
    setResending(true);
    setError("");
    setResentNote("");
    try {
      const { otpSentTo } = await resendOtp(pending.userId);
      const updated = { ...pending, otpSentTo };
      setPending(updated);
      savePendingVerification(updated);
      setResentNote("We have sent you a new code.");
      setSentAt(Date.now());
      setDigits(emptyDigits());
      inputs.current[0]?.focus();
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  }

  if (done) {
    return (
      <AuthDone
        title="Your email has been confirmed"
        text="You are now logged in. Opening your account."
      />
    );
  }

  return (
    <AuthLayout
      title="Confirm your email"
      text={
        <>
          We sent a <span className="whitespace-nowrap">{LENGTH}-digit</span> code to{" "}
          <span className="font-medium text-text">{pending.otpSentTo ?? "your email address"}</span>
          . It expires in {LIMITS.OTP_EXPIRY_MINUTES} minutes.
        </>
      }
      footer={
        <>
          Wrong email address?{" "}
          <Link to={ROUTES.SIGNUP} className="link" onClick={clearPendingVerification}>
            Start again
          </Link>
        </>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (code.length === LENGTH) verify(code);
          else setError(`Enter all ${LENGTH} digits`);
        }}
        className="space-y-6"
      >
        <div>
          <div
            className="flex justify-between gap-2"
            role="group"
            aria-label="Code from the email"
            aria-describedby={error ? "code-error" : undefined}
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputs.current[index] = el)}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onFocus={(e) => e.target.select()}
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                autoFocus={index === 0}
                maxLength={LENGTH}
                aria-label={`Digit ${index + 1}`}
                aria-invalid={error ? true : undefined}
                disabled={verifying}
                className={`field h-16 min-w-0 px-0 text-center text-2xl font-semibold tabular-nums sm:h-18 ${error ? "field-error" : ""}`}
              />
            ))}
          </div>
          {error && (
            <p id="code-error" role="alert" className="mt-2 flex gap-2 text-sm text-danger">
              <Icon name="alert" className="mt-0.5 h-4 w-4" /> {error}
            </p>
          )}
        </div>

        {resentNote && !error && <Notice tone="success">{resentNote}</Notice>}

        <Button type="submit" size="lg" className="w-full" loading={verifying}>
          Confirm
        </Button>
        <ResendCode sentAt={sentAt} onResend={handleResend} busy={resending} />
      </form>
    </AuthLayout>
  );
}
