// Screen:    ForgotPassword
// URL:       ROUTES.FORGOT_PASSWORD  ("/forgot-password")
// Job:       1) email -> AUTH.FORGOT_PASSWORD emails a code
//            2) code + new password -> AUTH.RESET_PASSWORD, which also logs the user in
//
// The server answers the same whether or not the email has an account, so this screen never
// says "no account found" (that would tell strangers who is registered).
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LIMITS, ROLES } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Input from "../../components/Input.jsx";
import Notice from "../../components/Notice.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import ResendCode from "../../components/ResendCode.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import AuthLayout, { AuthDone } from "../../layouts/AuthLayout.jsx";
import { forgotPassword } from "../../services/auth.service.js";
import { focusFirstError } from "../../utils/focusFirstError.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = new RegExp(`^\\d{${LIMITS.OTP_LENGTH}}$`);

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
  const [sentAt, setSentAt] = useState(0);

  usePageTitle("Reset your password");

  // Editing a field clears its error message
  const change = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const set = (event) => change(event.target.name, event.target.value);

  async function sendCode() {
    setBusy(true);
    setError("");
    try {
      await forgotPassword(email.trim());
      setStep("reset");
      setSentAt(Date.now());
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
      return focusFirstError(event.currentTarget);
    }
    setErrors({});
    await sendCode();
  }

  async function handleResend() {
    setNote("");
    if (await sendCode()) setNote("If an account exists for this email, we have sent a new code.");
  }

  async function handleReset(event) {
    event.preventDefault();
    const found = {};
    if (!CODE_PATTERN.test(form.code))
      found.code = `Enter the ${LIMITS.OTP_LENGTH} digits from the email`;
    if (form.password.length < LIMITS.PASSWORD_MIN_LENGTH) {
      found.password = `Use at least ${LIMITS.PASSWORD_MIN_LENGTH} characters`;
    }
    if (form.confirm !== form.password) found.confirm = "The passwords do not match";
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(event.currentTarget);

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

  if (step === "done") {
    return (
      <AuthDone
        title="Your password has been changed"
        text="You are now logged in. Opening your account."
      />
    );
  }

  const footer = (
    <Link to={ROUTES.LOGIN} className="link">
      Back to log in
    </Link>
  );

  if (step === "email") {
    return (
      <AuthLayout
        title="Forgot your password?"
        text="Enter the email address of your account. We will send you a code to choose a new password."
        footer={footer}
      >
        <form onSubmit={handleEmail} className="space-y-6" noValidate>
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors({});
            }}
            error={errors.email}
            autoFocus
          />
          {error && <Notice tone="danger">{error}</Notice>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Send the code
          </Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      text={
        <>
          If <span className="font-medium text-text">{email.trim()}</span> has an account, we sent
          it a <span className="whitespace-nowrap">{LIMITS.OTP_LENGTH}-digit</span> code. It expires
          in {LIMITS.OTP_EXPIRY_MINUTES} minutes.
        </>
      }
      footer={footer}
    >
      <form onSubmit={handleReset} className="space-y-6" noValidate>
        <Input
          label="Code from the email"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={LIMITS.OTP_LENGTH}
          value={form.code}
          onChange={(e) => change("code", e.target.value.replace(/\D/g, ""))}
          error={errors.code}
          className="[&_input]:tracking-widest"
          autoFocus
        />
        <PasswordInput
          label="New password"
          name="password"
          showStrength
          autoComplete="new-password"
          hint={`At least ${LIMITS.PASSWORD_MIN_LENGTH} characters`}
          value={form.password}
          onChange={set}
          error={errors.password}
        />
        <PasswordInput
          label="Confirm new password"
          name="confirm"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set}
          error={errors.confirm}
        />

        {error && <Notice tone="danger">{error}</Notice>}
        {note && !error && <Notice tone="success">{note}</Notice>}

        <div className="space-y-2">
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Change password and log in
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => {
              setStep("email");
              setError("");
              setNote("");
              setErrors({});
            }}
          >
            Use a different email address
          </Button>
        </div>
        <ResendCode sentAt={sentAt} onResend={handleResend} busy={busy} />
      </form>
    </AuthLayout>
  );
}
