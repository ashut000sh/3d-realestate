// Screen:    Account
// URL:       ROUTES.ACCOUNT  ("/account")
// Job:       The logged-in user's own details: name and phone (ProfileForm), emails on or off
//            (AUTH.ME, PATCH { emailNotifications }), password (PasswordForm).
import { useState } from "react";
import { ROLES } from "@realestate/shared";
import Avatar from "../../components/Avatar.jsx";
import { Switch } from "../../components/Choice.jsx";
import Icon from "../../components/Icon.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Panel from "../../components/Panel.jsx";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { updateProfile } from "../../services/auth.service.js";
import { monthLabel } from "../../utils/dates.js";
import PasswordForm from "./PasswordForm.jsx";
import ProfileForm from "./ProfileForm.jsx";

const ACCOUNT_KIND = {
  [ROLES.BUYER]: "Buyer account",
  [ROLES.SELLER]: "Seller account",
  [ROLES.ADMIN]: "Admin account",
};

// Saves at once. Off = only the bell on the site, no emails.
function EmailSwitch({ user, onSaved }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const on = user.emailNotifications !== false; // on by default (older saved logins lack it)

  async function handleChange() {
    setBusy(true);
    try {
      onSaved(await updateProfile({ emailNotifications: !on }));
    } catch (err) {
      toast(err.message, { tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Switch
      label="Email me about updates"
      hint="Booking updates, scan visits, the launch of your 3D tour and unread messages. These also appear under the bell at the top of the page."
      checked={on}
      onChange={handleChange}
      disabled={busy}
    />
  );
}

export default function Account() {
  usePageTitle("Account settings");
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const saved = (message) => (me) => {
    updateUser(me);
    toast(message(me));
  };

  return (
    <main>
      <PageHeader title="Account settings" />
      <div className="grid gap-4 lg:gap-5">
        <section
          aria-label="Your account"
          className="room flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-8"
        >
          <Avatar name={user.fullName} size="xl" className="ring-4 ring-white/15" />
          {/* The width it keeps sends the mark behind it to the next line on phones */}
          <div className="min-w-44 flex-1">
            <p className="text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">
              {user.fullName}
            </p>
            <p className="mt-1 text-white/75">
              {ACCOUNT_KIND[user.role]}, since {monthLabel(user.createdAt.slice(0, 10))}
            </p>
          </div>
          {user.isVerified && (
            <p className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-medium">
              <Icon name="mailCheck" className="h-5 w-5 text-brass" /> Email confirmed
            </p>
          )}
        </section>
        <Panel aside title="Profile" text="Your name and contact details.">
          <ProfileForm key={user.id} user={user} onSaved={saved(() => "Profile saved.")} />
        </Panel>
        <Panel aside title="Notifications">
          <EmailSwitch
            user={user}
            onSaved={saved((me) =>
              me.emailNotifications
                ? "Email notifications are on."
                : "Email notifications are off.",
            )}
          />
        </Panel>
        <Panel aside title="Password">
          <PasswordForm
            onChanged={saved(() => "Password changed. Your other devices have been logged out.")}
          />
        </Panel>
      </div>
    </main>
  );
}
