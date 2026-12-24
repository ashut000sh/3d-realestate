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
      hint="Booking requests and answers, scan visits, your 3D tour going live, and messages you have not read. They always show under the bell at the top of the page too."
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
      <div className="grid gap-12">
        <section aria-label="Your account" className="flex items-center gap-5">
          <Avatar name={user.fullName} size="lg" />
          <div className="min-w-0">
            <p className="text-lg font-semibold">{user.fullName}</p>
            <p className="text-muted">
              {ACCOUNT_KIND[user.role]}, since {monthLabel(user.createdAt.slice(0, 10))}
            </p>
            {user.isVerified && (
              <p className="mt-1 flex items-center gap-2 text-sm font-medium text-success">
                <Icon name="mailCheck" className="h-4 w-4" /> Email confirmed
              </p>
            )}
          </div>
        </section>
        <Panel aside title="Profile" text="Your name and how to reach you.">
          <ProfileForm key={user.id} user={user} onSaved={saved(() => "Profile saved.")} />
        </Panel>
        <Panel aside title="Notifications">
          <EmailSwitch
            user={user}
            onSaved={saved((me) => (me.emailNotifications ? "Emails are on." : "Emails are off."))}
          />
        </Panel>
        <Panel aside title="Password">
          <PasswordForm
            onChanged={saved(() => "Password changed. Your other devices are logged out.")}
          />
        </Panel>
      </div>
    </main>
  );
}
