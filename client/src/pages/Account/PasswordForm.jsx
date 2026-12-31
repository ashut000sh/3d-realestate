// New password on the Account page (AUTH.CHANGE_PASSWORD). Every other device is logged out.
import { useState } from "react";
import { LIMITS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Notice from "../../components/Notice.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { changePassword } from "../../services/auth.service.js";
import { focusFirstError } from "../../utils/focusFirstError.js";

const EMPTY = { current: "", password: "", confirm: "" };

export default function PasswordForm({ onChanged }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (key) => (event) => {
    const { value } = event.target;
    setForm((now) => ({ ...now, [key]: value }));
    setErrors((now) => ({ ...now, [key]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const element = event.currentTarget;
    const found = {};
    if (!form.current) found.current = "Enter your current password";
    if (form.password.length < LIMITS.PASSWORD_MIN_LENGTH) {
      found.password = `Use at least ${LIMITS.PASSWORD_MIN_LENGTH} characters`;
    }
    if (form.confirm !== form.password) found.confirm = "The passwords do not match";
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(element);

    setBusy(true);
    setError("");
    try {
      const me = await changePassword(form.current, form.password);
      setForm(EMPTY);
      onChanged(me);
    } catch (err) {
      if (err.status === 400 && /current password/i.test(err.message)) {
        setErrors({ current: err.message });
        focusFirstError(element);
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <PasswordInput
        label="Current password"
        name="currentPassword"
        value={form.current}
        onChange={change("current")}
        error={errors.current}
      />
      <div className="sm:col-start-1">
        <PasswordInput
          label="New password"
          name="newPassword"
          showStrength
          autoComplete="new-password"
          value={form.password}
          onChange={change("password")}
          error={errors.password}
        />
      </div>
      <PasswordInput
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        value={form.confirm}
        onChange={change("confirm")}
        error={errors.confirm}
      />
      {error && (
        <Notice tone="danger" className="sm:col-span-2">
          {error}
        </Notice>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2">
        <p className="text-sm text-muted">
          You will stay logged in on this device. All other devices will be logged out.
        </p>
        <Button type="submit" loading={busy} className="max-sm:w-full">
          Change password
        </Button>
      </div>
    </form>
  );
}
