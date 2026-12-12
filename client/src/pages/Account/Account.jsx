// Screen:    Account
// URL:       ROUTES.ACCOUNT  ("/account")
// Job:       The logged-in user's own details. Edit name and phone (AUTH.ME, PATCH), change the
//            password (AUTH.CHANGE_PASSWORD; logs out every other device).
//            The email is shown but can't be changed: it is the login and was verified.
//            Email notifications on/off (AUTH.ME, PATCH { emailNotifications }).
import { useState } from "react";
import { LIMITS } from "@realestate/shared";
import Avatar from "../../components/Avatar.jsx";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Input from "../../components/Input.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { changePassword, updateProfile } from "../../services/auth.service.js";

const ROLE_LABEL = { buyer: "Buyer", seller: "Seller", admin: "Admin" };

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

function Section({ icon, title, text, children }) {
  return (
    <section className="card grid gap-6 p-6 md:grid-cols-[16rem_1fr] md:p-8">
      <div>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <h2 className="mt-3 text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

function ProfileForm({ user, onSaved }) {
  const [form, setForm] = useState({ fullName: user.fullName, phone: user.phone ?? "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const changed = form.fullName.trim() !== user.fullName || form.phone !== (user.phone ?? "");

  async function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (form.fullName.trim().length < 2) found.fullName = "Please enter your full name";
    if (form.phone && !/^\d{10}$/.test(form.phone)) found.phone = "Phone must be 10 digits";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setError("");
    try {
      const me = await updateProfile({ fullName: form.fullName.trim(), phone: form.phone });
      setForm({ fullName: me.fullName, phone: me.phone ?? "" });
      onSaved(me);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Input
        label="Full name"
        name="fullName"
        icon="user"
        autoComplete="name"
        value={form.fullName}
        onChange={(e) => {
          setForm({ ...form, fullName: e.target.value });
          setErrors((err) => ({ ...err, fullName: undefined }));
        }}
        error={errors.fullName}
      />
      <Input
        label="Phone (optional)"
        name="phone"
        icon="phone"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="98XXXXXXXX"
        maxLength={10}
        value={form.phone}
        onChange={(e) => {
          setForm({ ...form, phone: e.target.value.replace(/\D/g, "") });
          setErrors((err) => ({ ...err, phone: undefined }));
        }}
        error={errors.phone}
        hint="Sellers and hosts see it when you book a visit or a stay."
      />
      <Input
        label="Email"
        name="email"
        icon="mail"
        value={user.email}
        readOnly
        disabled
        hint="Your email is your login, so it can't be changed here."
      />
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex justify-end">
        <Button type="submit" loading={saving} disabled={!changed}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

function PasswordForm({ onChanged }) {
  const empty = { current: "", password: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value });
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (!form.current) found.current = "Enter your current password";
    if (form.password.length < LIMITS.PASSWORD_MIN_LENGTH) {
      found.password = `Use at least ${LIMITS.PASSWORD_MIN_LENGTH} characters`;
    }
    if (form.confirm !== form.password) found.confirm = "The passwords don't match";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setError("");
    try {
      const me = await changePassword(form.current, form.password);
      setForm(empty);
      onChanged(me);
    } catch (err) {
      if (err.status === 400 && /current password/i.test(err.message)) {
        setErrors({ current: err.message });
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <PasswordInput
        label="Current password"
        name="currentPassword"
        value={form.current}
        onChange={set("current")}
        error={errors.current}
      />
      <PasswordInput
        label="New password"
        name="newPassword"
        showStrength
        autoComplete="new-password"
        placeholder={`At least ${LIMITS.PASSWORD_MIN_LENGTH} characters`}
        value={form.password}
        onChange={set("password")}
        error={errors.password}
      />
      <PasswordInput
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Type it again"
        value={form.confirm}
        onChange={set("confirm")}
        error={errors.confirm}
      />
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">You'll stay logged in here; other devices log out.</p>
        <Button type="submit" loading={saving}>
          Change password
        </Button>
      </div>
    </form>
  );
}

// On/off switch that saves straight away. Off = only the bell in the app, no emails.
function EmailSwitch({ user, onSaved }) {
  const on = user.emailNotifications !== false; // on by default (older saved logins lack it)
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setSaving(true);
    setError("");
    try {
      onSaved(await updateProfile({ emailNotifications: !on }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 rounded-xl border border-border p-4">
        <div>
          <p id="email-notifications-label" className="font-medium">
            Email me about updates
          </p>
          <p className="mt-1 text-sm text-muted">
            Booking requests and answers, 3D scan dates, your tour going live, and new messages
            while you're away. They always show under the bell too.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="email-notifications-label"
          onClick={toggle}
          disabled={saving}
          className={`relative mt-1 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:opacity-60 ${
            on ? "bg-primary" : "bg-border"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${
              on ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}

export default function Account() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  usePageTitle("Account settings");

  const joined = new Date(user.createdAt).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });

  return (
    <main className="page max-w-5xl space-y-8">
      <header>
        <p className="eyebrow">Your account</p>
        <h1 className="page-title mt-2">Account settings</h1>
      </header>

      <div className="card flex flex-wrap items-center gap-4 p-6">
        <Avatar name={user.fullName} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{user.fullName}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary">{ROLE_LABEL[user.role] ?? user.role} account</Badge>
          {user.isVerified && (
            <Badge tone="success">
              <Icon name="check" className="h-3.5 w-3.5" /> Email verified
            </Badge>
          )}
          <Badge>Member since {joined}</Badge>
        </div>
      </div>

      <Section icon="user" title="Profile" text="Your name and phone number on Aawas.">
        <ProfileForm
          key={user.id}
          user={user}
          onSaved={(me) => {
            updateUser(me);
            toast("Profile saved");
          }}
        />
      </Section>

      <Section
        icon="bell"
        title="Notifications"
        text="Updates always show under the bell at the top. Choose if you also want emails."
      >
        <EmailSwitch
          user={user}
          onSaved={(me) => {
            updateUser(me);
            toast(me.emailNotifications ? "Email notifications on" : "Email notifications off");
          }}
        />
      </Section>

      <Section
        icon="key"
        title="Password"
        text="Change it any time. If you forget it, use “Forgot password?” on the log in page."
      >
        <PasswordForm
          onChanged={(me) => {
            updateUser(me);
            toast("Password changed. Other devices are logged out");
          }}
        />
      </Section>
    </main>
  );
}
