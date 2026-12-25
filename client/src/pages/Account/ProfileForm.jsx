// Name and phone on the Account page (AUTH.ME, PATCH). The email is the login and was confirmed,
// so it is shown but can't be changed.
import { useState } from "react";
import Button from "../../components/Button.jsx";
import Input from "../../components/Input.jsx";
import Notice from "../../components/Notice.jsx";
import { updateProfile } from "../../services/auth.service.js";
import { focusFirstError } from "../../utils/focusFirstError.js";

const formOf = (user) => ({ fullName: user.fullName, phone: user.phone ?? "" });

export default function ProfileForm({ user, onSaved }) {
  const [form, setForm] = useState(() => formOf(user));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const changed = form.fullName.trim() !== user.fullName || form.phone !== (user.phone ?? "");

  const change = (key, value) => {
    setForm((now) => ({ ...now, [key]: value }));
    setErrors((now) => ({ ...now, [key]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (form.fullName.trim().length < 2) found.fullName = "Enter your full name";
    if (form.phone && !/^\d{10}$/.test(form.phone)) found.phone = "Enter all 10 digits";
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(event.currentTarget);

    setBusy(true);
    setError("");
    try {
      const me = await updateProfile({ fullName: form.fullName.trim(), phone: form.phone });
      setForm(formOf(me));
      onSaved(me);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Input
        label="Full name"
        name="fullName"
        autoComplete="name"
        value={form.fullName}
        onChange={(event) => change("fullName", event.target.value)}
        error={errors.fullName}
      />
      <Input
        label="Phone"
        optional
        name="phone"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={10}
        value={form.phone}
        onChange={(event) => change("phone", event.target.value.replace(/\D/g, ""))}
        error={errors.phone}
        hint="Sellers see it when you book a viewing or a stay."
      />
      <Input
        label="Email"
        name="email"
        value={user.email}
        disabled
        hint="You log in with this address, so it cannot be changed here."
        className="sm:col-span-2"
      />
      {error && (
        <Notice tone="danger" className="sm:col-span-2">
          {error}
        </Notice>
      )}
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={busy} disabled={!changed} className="max-sm:w-full">
          Save changes
        </Button>
      </div>
    </form>
  );
}
