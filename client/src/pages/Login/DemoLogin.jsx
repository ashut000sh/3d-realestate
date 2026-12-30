// The demo accounts on the log in page: one press, no password. Only in a build with
// VITE_DEMO_LOGIN=yes, for a demo server that strangers can open (server: DEMO_BUYER, DEMO_SELLER).
// <DemoLogin onDone={(user) => ...} />
import { useState } from "react";
import { ROLES } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Notice from "../../components/Notice.jsx";
import { useAuth } from "../../hooks/useAuth.jsx";

export const DEMO_LOGIN = import.meta.env.VITE_DEMO_LOGIN === "yes";

const ACCOUNTS = [
  {
    role: ROLES.BUYER,
    label: "Log in as a buyer",
    text: "Save homes, book viewings and message sellers",
  },
  {
    role: ROLES.SELLER,
    label: "Log in as a seller",
    text: "View your listings, statistics and bookings",
  },
];

export default function DemoLogin({ onDone }) {
  const { loginDemo } = useAuth();
  const [busy, setBusy] = useState(null); // the role that is logging in
  const [error, setError] = useState(null);

  async function enter(role) {
    setBusy(role);
    setError(null);
    try {
      onDone(await loginDemo(role));
    } catch (err) {
      setError(err.message);
      setBusy(null);
    }
  }

  return (
    <section aria-label="Shared accounts">
      <ul className="grid gap-4 sm:grid-cols-2">
        {ACCOUNTS.map(({ role, label, text }) => (
          <li key={role}>
            <Button
              type="button"
              size="lg"
              className="w-full"
              loading={busy === role}
              disabled={busy !== null && busy !== role}
              onClick={() => enter(role)}
            >
              {label}
            </Button>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>
      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
      <p className="mt-6 text-sm text-muted">
        These two accounts are shared. Please do not enter private information.
      </p>
      <p className="mt-8 flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or with a password
      </p>
    </section>
  );
}
