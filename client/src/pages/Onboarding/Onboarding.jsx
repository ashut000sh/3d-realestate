// Screen:    Onboarding
// URL:       ROUTES.ONBOARDING  ("/welcome")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: 2 Onboarding
// Job:       What Aawas is, on one page, then Browse homes / Create an account / Log in.
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button.jsx";
import HouseCover from "../../components/HouseCover.jsx";
import Icon from "../../components/Icon.jsx";
import Logo from "../../components/Logo.jsx";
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
    text: "From room to room, on any device",
  },
  {
    icon: "ruler",
    title: "Measure the rooms",
    text: "Two points show the distance",
  },
  {
    icon: "calendar",
    title: "Compare and book",
    text: "Three homes side by side, then a viewing",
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
    <main className="inside bg-void!">
      <HouseCover aria-labelledby="welcome-title" className="pb-4">
        {() => (
          <>
            <header className="absolute inset-x-0 top-0 px-2 pt-2 sm:px-3 lg:px-4 lg:pt-3">
              <div className="nav-dark mx-auto flex h-14 max-w-[104rem] items-center justify-between rounded-card pr-1.5 pl-3 ring-1 lg:h-16 lg:pr-2.5 lg:pl-4">
                <Logo tone="light" />
                <Button variant="light" size="sm" onClick={() => go(ROUTES.LOGIN)}>
                  Log in
                </Button>
              </div>
            </header>
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
              <div className="max-w-3xl">
                <h1 id="welcome-title" className="poster animate-arrive">
                  See a home in 3D before you visit it
                </h1>
                <p className="mt-4 animate-arrive text-lg font-medium text-white/90 delay-100 lg:text-xl">
                  Homes for sale, for rent and for short stays in Nepal.
                </p>
                <div className="mt-6 flex animate-arrive gap-2 delay-200 max-sm:flex-col">
                  <Button size="lg" variant="sun" onClick={() => go(ROUTES.HOME)}>
                    Browse homes <Icon name="arrowRight" className="h-5 w-5" />
                  </Button>
                  <Button size="lg" variant="light" onClick={() => go(ROUTES.SIGNUP)}>
                    Create an account
                  </Button>
                </div>
                <p className="mt-4 animate-arrive text-sm text-white/80 delay-200">
                  You can look at homes and open 3D tours without an account.
                </p>
              </div>
              <div className="w-full animate-arrive delay-300 sm:w-[24rem]">
                <ul className="glass px-5 py-2">
                  {POINTS.map((point) => (
                    <li
                      key={point.title}
                      className="flex items-center gap-4 border-white/15 py-3.5 not-first:border-t"
                    >
                      <Icon name={point.icon} className="h-6 w-6 shrink-0 text-sun" />
                      <span>
                        <span className="block font-semibold">{point.title}</span>
                        <span className="block text-sm text-white/80">{point.text}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 px-3 text-sm text-white/75">
                  Sample home, made in Blender. Not a real scan or a real property.
                </p>
              </div>
            </div>
          </>
        )}
      </HouseCover>
    </main>
  );
}
