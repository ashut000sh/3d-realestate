// Screen:    Signup
// URL:       ROUTES.SIGNUP  ("/signup")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 3 Sign Up / Role
// Job:       Sign-up form + role picker (buyer, seller). Calls AUTH.SIGNUP, then goes to OTP.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LIMITS, ROLES } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import { Radio } from "../../components/Choice.jsx";
import Input from "../../components/Input.jsx";
import Notice from "../../components/Notice.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import AuthLayout from "../../layouts/AuthLayout.jsx";
import { signup } from "../../services/auth.service.js";
import { focusFirstError } from "../../utils/focusFirstError.js";
import { DEMO_LOGIN } from "../Login/DemoLogin.jsx";
import { savePendingVerification } from "../Otp/pendingVerification.js";

const ROLE_OPTIONS = [
  { role: ROLES.BUYER, icon: "search", label: "Find a home", hint: "Buy, rent or book a stay" },
  { role: ROLES.SELLER, icon: "key", label: "List a property", hint: "Sell it or rent it out" },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};
  if (form.fullName.trim().length < 2) errors.fullName = "Enter your full name";
  if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = "Enter a valid email address";
  if (form.phone && !/^\d{10}$/.test(form.phone))
    errors.phone = "Enter a phone number of 10 digits";
  if (form.password.length < LIMITS.PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${LIMITS.PASSWORD_MIN_LENGTH} characters`;
  }
  return errors;
}

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    role: ROLES.BUYER,
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [errors, setErrors] = useState({}); // one per field, and { form }
  const [submitting, setSubmitting] = useState(false);

  usePageTitle("Sign up");

  // Editing a field clears its error message
  const change = (key, value) => {
    setForm((now) => ({ ...now, [key]: value }));
    setErrors((now) => ({ ...now, [key]: undefined, form: undefined }));
  };
  const set = (event) => change(event.target.name, event.target.value);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(formElement);

    setSubmitting(true);
    try {
      const result = await signup({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone || undefined,
        password: form.password,
        role: form.role,
      });
      const pending = { userId: result.userId, otpSentTo: result.otpSentTo };
      savePendingVerification(pending);
      navigate(ROUTES.OTP, { state: pending });
    } catch (err) {
      if (err.status === 409) {
        setErrors({ email: "This email already has an account. Log in instead." });
        focusFirstError(formElement);
      } else setErrors({ form: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  if (DEMO_LOGIN) {
    return (
      <AuthLayout
        title="New accounts are closed"
        text="This is a demo. You can try everything with one of the two demo accounts."
      >
        <Button to={ROUTES.LOGIN} size="lg">
          Go to the demo accounts
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create an account"
      text="We will send a code to your email address to confirm that it is yours."
      footer={
        <>
          Already have an account?{" "}
          <Link to={ROUTES.LOGIN} className="link">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <fieldset>
          <legend className="label">What would you like to do?</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLE_OPTIONS.map((option) => (
              <Radio
                key={option.role}
                name="role"
                value={option.role}
                icon={option.icon}
                label={option.label}
                hint={option.hint}
                checked={form.role === option.role}
                onChange={set}
              />
            ))}
          </div>
        </fieldset>

        <Input
          label="Full name"
          name="fullName"
          autoComplete="name"
          value={form.fullName}
          onChange={set}
          error={errors.fullName}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set}
          error={errors.email}
        />
        <Input
          label="Phone"
          optional
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          hint="A mobile number, 98XXXXXXXX"
          maxLength={10}
          value={form.phone}
          onChange={(event) => change("phone", event.target.value.replace(/\D/g, ""))}
          error={errors.phone}
        />
        <PasswordInput
          label="Password"
          name="password"
          showStrength
          autoComplete="new-password"
          hint={`At least ${LIMITS.PASSWORD_MIN_LENGTH} characters`}
          value={form.password}
          onChange={set}
          error={errors.password}
        />

        {errors.form && <Notice tone="danger">{errors.form}</Notice>}

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
