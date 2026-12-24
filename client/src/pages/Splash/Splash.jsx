// Screen:    Splash
// URL:       ROUTES.SPLASH  ("/")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 1 Splash
// Job:       Check if the user is logged in, then send them on. No waiting beyond that.
//
// Where it goes next: logged in -> Home (admins -> Admin). First visit -> Onboarding.
// Came back logged out -> Home (onboarding is only shown once).
import { Navigate } from "react-router-dom";
import { ROLES } from "@realestate/shared";
import Loader from "../../components/Loader.jsx";
import Logo from "../../components/Logo.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { hasSeenOnboarding } from "../Onboarding/Onboarding.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";

function nextPage(user) {
  if (user?.role === ROLES.ADMIN) return ROUTES.ADMIN;
  if (!user && !hasSeenOnboarding()) return ROUTES.ONBOARDING;
  return ROUTES.HOME;
}

export default function Splash() {
  const { user, ready } = useAuth();
  usePageTitle(null);

  if (ready) return <Navigate to={nextPage(user)} replace />;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-surface">
      <Logo />
      <Loader label="Opening Aawas" />
    </main>
  );
}
