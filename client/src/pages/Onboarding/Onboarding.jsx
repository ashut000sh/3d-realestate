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
import SampleNote from "../../components/SampleNote.jsx";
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

export default function Onboarding() {
  const navigate = useNavigate();

  function go(to) {
    markSeen();
    navigate(to);
  }

  usePageTitle("Welcome");

  return (
    <main className="inside relative bg-void!">
      <header className="absolute inset-x-0 top-0 z-10 px-2 pt-2 sm:px-3 lg:px-4 lg:pt-3">
        <div className="mx-auto flex max-w-[104rem] items-center justify-between">
          <span className="ios-glass flex h-13 items-center pr-5 pl-2.5 lg:h-14">
            <Logo />
          </span>
          <button
            type="button"
            onClick={() => go(ROUTES.LOGIN)}
            className="ios-glass flex h-13 items-center px-6 font-medium lg:h-14"
          >
            Log in
          </button>
        </div>
      </header>
      <HouseCover aria-labelledby="welcome-title" className="pb-4">
        {() => (
          <>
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
              <SampleNote className="mt-1 animate-arrive text-white/80 delay-200" />
            </div>
          </>
        )}
      </HouseCover>
    </main>
  );
}
