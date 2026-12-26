// Wrap a page that needs a logged-in user (optionally with a certain role).
// <RequireAuth><Chat /></RequireAuth>      <RequireAuth role="admin"><AdminDashboard /></RequireAuth>
// Logged out -> Login (and back here afterwards). Wrong role -> a message that says why.
import { Navigate, useLocation } from "react-router-dom";
import { ROLES } from "@realestate/shared";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.jsx";
import Button from "./Button.jsx";
import Loader from "./Loader.jsx";
import ResultCard from "./ResultCard.jsx";

// "a buyer account", "an admin account"
const roleWords = (role) => `${role === ROLES.ADMIN ? "an" : "a"} ${role} account`;

export default function RequireAuth({ role, children }) {
  const { user, ready, waiting } = useAuth();
  const location = useLocation();

  if (!ready || waiting) return <Loader fullScreen label="Checking your account" />;
  if (!user) {
    return (
      <Navigate to={ROUTES.LOGIN} replace state={{ from: location.pathname + location.search }} />
    );
  }
  if (role && user.role !== role) {
    return (
      <main className="page">
        <ResultCard
          icon="lock"
          title={`This page is for ${role}s`}
          text={`You are logged in with ${roleWords(user.role)}. Log in with ${roleWords(role)} to open this page.`}
          actions={<Button to={ROUTES.HOME}>Go to the home page</Button>}
        />
      </main>
    );
  }
  return children;
}
