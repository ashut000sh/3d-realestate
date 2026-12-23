// Screen:    Onboarding
// URL:       ROUTES.ONBOARDING  ("/welcome")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 2 Onboarding
// Job:       What Aawas is, on one page, then Browse homes / Create an account / Log in.
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Logo from "../../components/Logo.jsx";
import TourPicture, { TOUR_PICTURE_TITLE } from "../../components/TourPicture.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";

// Remember that onboarding was shown, so Splash skips it next time
const SEEN_KEY = "aawas:onboarded";
export function hasSeenOnboarding() {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}
function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // private mode: onboarding just shows again next time
  }
}

const POINTS = [
  {
    icon: "cube",
    title: "Look around in 3D",
    text: "Walk through a home from room to room, on a phone or a computer.",
  },
  {
    icon: "ruler",
    title: "Measure the rooms",
    text: "Choose two points in a tour to see the distance between them.",
  },
  {
    icon: "compare",
    title: "Compare and book",
    text: "Put up to three homes side by side, write to the seller and book a viewing or a stay.",
  },
];

export default function Onboarding() {
  const navigate = useNavigate();

  function go(to) {
    markSeen();
    navigate(to);
  }

  usePageTitle("Welcome");

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-border">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Logo />
          <Button variant="ghost" className="-mr-4" onClick={() => go(ROUTES.LOGIN)}>
            Log in
          </Button>
        </div>
      </header>

      <main className="wrap grid flex-1 items-center gap-12 py-8 lg:grid-cols-2">
        <div>
          <h1 className="page-title">See a home in 3D before you visit it</h1>
          <p className="mt-2 max-w-xl text-muted">
            Aawas is a property site for Nepal, with homes for sale, for rent and for short stays.
          </p>

          <ul className="mt-6 max-w-xl divide-y divide-border border-y border-border">
            {POINTS.map((point) => (
              <li key={point.title} className="flex gap-4 py-4">
                <Icon name={point.icon} className="h-6 w-6 text-primary" />
                <div>
                  <h2 className="font-semibold">{point.title}</h2>
                  <p className="text-muted">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex gap-2 max-sm:flex-col">
            <Button size="lg" onClick={() => go(ROUTES.HOME)}>
              Browse homes
            </Button>
            <Button size="lg" variant="secondary" onClick={() => go(ROUTES.SIGNUP)}>
              Create an account
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted">
            You can look at homes and open 3D tours without an account.
          </p>
        </div>

        <figure className="max-lg:hidden">
          <TourPicture />
          <figcaption className="mt-3 text-sm text-muted">
            Sample tour: {TOUR_PICTURE_TITLE}
          </figcaption>
        </figure>
      </main>
    </div>
  );
}
