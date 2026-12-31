// Screen:    NotFound
// URL:       ROUTES.NOT_FOUND  ("*")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: -
// Job:       404 page with a way back.
import Button from "../../components/Button.jsx";
import HouseCover from "../../components/HouseCover.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";

export default function NotFound() {
  usePageTitle("Page not found");

  return (
    <main>
      <HouseCover word="404" aria-labelledby="missing-title" className="cover-under-header">
        {() => (
          <div className="pb-6 lg:pb-10">
            <h1 id="missing-title" className="poster animate-arrive">
              This page
              <br />
              was not found
            </h1>
            <p className="mt-4 max-w-md text-lg font-medium text-white/90 lg:text-xl">
              The address may be incorrect, or the page may have been removed.
            </p>
            <div className="mt-7 flex flex-wrap gap-2 max-sm:flex-col">
              <Button to={ROUTES.HOME} variant="sun" size="lg">
                Go to the home page
              </Button>
              <Button to={ROUTES.SEARCH} variant="light" size="lg">
                Explore homes
              </Button>
            </div>
          </div>
        )}
      </HouseCover>
    </main>
  );
}
