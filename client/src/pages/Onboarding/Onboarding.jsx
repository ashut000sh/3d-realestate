// Screen:    Onboarding
// URL:       ROUTES.ONBOARDING  ("/welcome")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 2 Onboarding
// Job:       What Aawas is, on one page, then Browse homes / Create an account / Log in.
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button.jsx";
import Logo from "../../components/Logo.jsx";
import SidePicture from "../../components/SidePicture.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { tourPreview } from "../../utils/tourPictures.js";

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

// The same home as on the home page
const PICTURE = {
  ...tourPreview("/tours/aawas-nepali-house.glb"),
  alt: "3D tour of a three-storey brick house with solar panels, seen from above",
  caption: "Sample tour: a house made in Blender, not a scan of a real property.",
};

const POINTS = [
  {
    title: "Look around in 3D",
    text: "Walk through a home from room to room, on a phone or a computer.",
  },
  {
    title: "Measure the rooms",
    text: "Choose two points in a tour to see the distance between them.",
  },
  {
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
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-header items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          <Logo />
          <Button variant="ghost" className="-mr-4" onClick={() => go(ROUTES.LOGIN)}>
            Log in
          </Button>
        </header>
        <SidePicture {...PICTURE} className="h-72 sm:h-96 lg:hidden" />

        <main className="flex flex-1 flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
          <h1 className="max-w-2xl page-title">See a home in 3D before you visit it</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Aawas is a property site for Nepal, with homes for sale, for rent and for short stays.
          </p>
          <div className="mt-8 flex gap-2 max-sm:flex-col">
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

          <dl className="mt-12 max-w-2xl divide-y divide-border border-t border-border">
            {POINTS.map((point) => (
              <div key={point.title} className="gap-8 py-5 sm:grid sm:grid-cols-[13rem_1fr]">
                <dt className="font-medium">{point.title}</dt>
                <dd className="text-muted">{point.text}</dd>
              </div>
            ))}
          </dl>
        </main>
      </div>
      <SidePicture {...PICTURE} className="sticky top-0 h-dvh max-lg:hidden" />
    </div>
  );
}
