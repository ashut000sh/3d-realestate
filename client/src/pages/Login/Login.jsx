// Screen:    Login
// URL:       ROUTES.LOGIN  ("/login")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 3 Sign Up / Role
// Job:       Email + password. Calls AUTH.LOGIN, stores token, goes to Home.
//
// Not verified yet (403)? We send a fresh code and go to the OTP screen.
// Forgot the password? The link goes to ROUTES.FORGOT_PASSWORD with the email typed so far.
// Came here from a protected page? We go back there after logging in.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROLES } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Input from "../../components/Input.jsx";
import Notice from "../../components/Notice.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import AuthLayout from "../../layouts/AuthLayout.jsx";
import { resendOtp } from "../../services/auth.service.js";
import { focusFirstError } from "../../utils/focusFirstError.js";
import { savePendingVerification } from "../Otp/pendingVerification.js";
import DemoLogin, { DEMO_LOGIN } from "./DemoLogin.jsx";

// Seed accounts (npm run db:seed). Only shown while developing, never in a real build.
const DEMO_ACCOUNTS = [
  { label: "Buyer", email: "gita.buyer@test.com" },
  { label: "Seller", email: "ram.seller@test.com" },
  { label: "Admin", email: "admin@test.com" },
];
const DEMO_PASSWORD = "Password123!";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({}); // { email, password, form }
  const [submitting, setSubmitting] = useState(false);

  usePageTitle("Log in");

  const fill = (values) => {
    setForm((now) => ({ ...now, ...values })); // the newest state: password managers fill both at once
    setErrors({});
  };
  const set = (event) => fill({ [event.target.name]: event.target.value });

  const enter = (user) =>
    navigate(from ?? (user.role === ROLES.ADMIN ? ROUTES.ADMIN : ROUTES.HOME), { replace: true });

  async function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (!form.email.trim()) found.email = "Enter your email address";
    if (!form.password) found.password = "Enter your password";
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(event.currentTarget);

    setSubmitting(true);
    try {
      enter(await login(form.email.trim(), form.password));
    } catch (err) {
      if (err.status === 403 && err.data?.userId) {
        // Signed up but never entered the code: send a new one and verify now
        let otpSentTo = null;
        try {
          otpSentTo = (await resendOtp(err.data.userId)).otpSentTo;
        } catch {
          // 429 (asked too recently): the last code is still valid
        }
        const pending = { userId: err.data.userId, otpSentTo, next: from };
        savePendingVerification(pending);
        navigate(ROUTES.OTP, { state: pending });
        return;
      }
      setErrors({ form: err.status === 401 ? "The email or password is incorrect." : err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Log in"
      text="To save homes, write to sellers and book viewings."
      footer={
        !DEMO_LOGIN && (
          <>
            New to Aawas?{" "}
            <Link to={ROUTES.SIGNUP} className="link">
              Create an account
            </Link>
          </>
        )
      }
    >
      {from && <Notice className="mb-6">Log in to open that page.</Notice>}
      {DEMO_LOGIN && <DemoLogin onDone={enter} />}
      <form onSubmit={handleSubmit} className={`space-y-6 ${DEMO_LOGIN ? "mt-6" : ""}`} noValidate>
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set}
          error={errors.email}
        />
        <div>
          <PasswordInput
            label="Password"
            name="password"
            value={form.password}
            onChange={set}
            error={errors.password}
          />
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            state={{ email: form.email.trim() }}
            className="link inline-flex h-11 items-center text-sm"
          >
            Forgot your password?
          </Link>
        </div>

        {errors.form && <Notice tone="danger">{errors.form}</Notice>}

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Log in
        </Button>
      </form>

      {import.meta.env.DEV && (
        <div className="mt-8">
          <p className="text-sm text-muted">Test accounts, shown during development only</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.email}
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => fill({ email: account.email, password: DEMO_PASSWORD })}
              >
                {account.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
