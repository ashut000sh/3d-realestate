// Screen:    ForgotPassword
// URL:       ROUTES.FORGOT_PASSWORD  ("/forgot-password")
// Job:       1) email -> AUTH.FORGOT_PASSWORD emails a code
//            2) code + new password -> AUTH.RESET_PASSWORD, which also logs the user in
//
// The server answers the same whether or not the email has an account, so this screen never
// says "no account found" (that would tell strangers who is registered).
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LIMITS, ROLES } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Input from "../../components/Input.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import AuthLayout from "../../layouts/AuthLayout.jsx";
import { forgotPassword } from "../../services/auth.service.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = new RegExp(`^\\d{${LIMITS.OTP_LENGTH}}$`);

function ErrorNote({ children }) {
  return (
    <p
      className="flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
      role="alert"
    >
      <Icon name="alert" className="h-4 w-4 shrink-0" /> {children}
    </p>
  );
}

export default function ForgotPassword() {
  const { finishReset } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // "email" -> "reset" -> "done"
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState(location.state?.email ?? "");
  const [form, setForm] = useState({ code: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  usePageTitle("Reset your password");

  // Tick once a second for the resend countdown
  useEffect(() => {
    if (step !== "reset") return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [step]);

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  // Editing a field clears its error message
  const change = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const set = (key) => (event) => change(key, event.target.value);

  async function sendCode() {
    setBusy(true);
    setError("");
    try {
      await forgotPassword(email.trim());
      setStep("reset");
      setResendAt(Date.now() + LIMITS.OTP_RESEND_SECONDS * 1000);
      setNow(Date.now());
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleEmail(event) {
    event.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setErrors({ email: "Enter a valid email address" });
      return;
    }
    setErrors({});
    await sendCode();
  }

  async function handleResend() {
    setNote("");
    if (await sendCode()) setNote("If the email has an account, a new code is on its way.");
  }

  async function handleReset(event) {
    event.preventDefault();
    const found = {};
    if (!CODE_PATTERN.test(form.code)) found.code = `Enter the ${LIMITS.OTP_LENGTH}-digit code`;
    if (form.password.length < LIMITS.PASSWORD_MIN_LENGTH) {
      found.password = `Use at least ${LIMITS.PASSWORD_MIN_LENGTH} characters`;
    }
    if (form.confirm !== form.password) found.confirm = "The passwords don't match";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setError("");
    setNote("");
    try {
      const user = await finishReset(email.trim(), form.code, form.password);
      setStep("done");
      const home = user.role === ROLES.ADMIN ? ROUTES.ADMIN : ROUTES.HOME;
      setTimeout(() => navigate(home, { replace: true }), 1200);
    } catch (err) {
      setError(err.message);
      setForm((f) => ({ ...f, code: "" }));
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <>
      Remembered it?{" "}
      <Link to={ROUTES.LOGIN} className="link">
        Back to log in
      </Link>
    </>
  );

  if (step === "done") {
    return (
      <AuthLayout title="Password changed" subtitle="You're logged in. Taking you in...">
        <div className="flex animate-scale-in flex-col items-center py-6">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-success-soft text-success">
            <Icon name="check" className="h-10 w-10" strokeWidth={2.5} />
          </span>
        </div>
      </AuthLayout>
    );
  }

  if (step === "email") {
    return (
      <AuthLayout
        title="Forgot your password?"
        subtitle="Enter the email you signed up with and we'll send you a code to choose a new one."
        footer={footer}
      >
        <form onSubmit={handleEmail} className="space-y-5" noValidate>
          <Input
            label="Email"
            name="email"
            type="email"
            icon="mail"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors({});
            }}
            error={errors.email}
            autoFocus
          />
          {error && <ErrorNote>{error}</ErrorNote>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Send code
          </Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={
        <>
          If <span className="font-semibold text-ink">{email.trim()}</span> has an account, we sent
          it a {LIMITS.OTP_LENGTH}-digit code. It expires in {LIMITS.OTP_EXPIRY_MINUTES} minutes.
        </>
      }
      footer={footer}
    >
      <form onSubmit={handleReset} className="space-y-5" noValidate>
        <Input
          label="Code from the email"
          name="code"
          icon="key"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder={"0".repeat(LIMITS.OTP_LENGTH)}
          maxLength={LIMITS.OTP_LENGTH}
          value={form.code}
          onChange={(e) => change("code", e.target.value.replace(/\D/g, ""))}
          error={errors.code}
          className="[&_input]:tracking-[0.3em]"
          autoFocus
        />
        <PasswordInput
          label="New password"
          name="password"
          showStrength
          autoComplete="new-password"
          placeholder={`At least ${LIMITS.PASSWORD_MIN_LENGTH} characters`}
          value={form.password}
          onChange={set("password")}
          error={errors.password}
        />
        <PasswordInput
          label="Confirm new password"
          name="confirm"
          autoComplete="new-password"
          placeholder="Type it again"
          value={form.confirm}
          onChange={set("confirm")}
          error={errors.confirm}
        />

        {error && <ErrorNote>{error}</ErrorNote>}
        {note && !error && (
          <p className="flex items-center gap-2 rounded-xl bg-success-soft px-4 py-3 text-sm text-success">
            <Icon name="check" className="h-4 w-4 shrink-0" /> {note}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Change password and log in
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <button
            type="button"
            className="link"
            onClick={() => {
              setStep("email");
              setError("");
              setNote("");
              setErrors({});
            }}
          >
            Use a different email
          </button>
          {secondsLeft > 0 ? (
            <span>
              Resend in{" "}
              <span className="font-semibold text-ink tabular-nums">
                0:{String(secondsLeft).padStart(2, "0")}
              </span>
            </span>
          ) : (
            <button type="button" onClick={handleResend} disabled={busy} className="link">
              Resend code
            </button>
          )}
        </div>
        {import.meta.env.DEV && (
          <p className="text-center text-xs text-muted">
            Developing locally? The code is printed in the server terminal.
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
