// Screen:    NotFound
// URL:       ROUTES.NOT_FOUND  ("*")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: -
// Job:       404 page with a way back.
import Button from "../../components/Button.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import SidePicture from "../../components/SidePicture.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";

export default function NotFound() {
  usePageTitle("Page not found");

  return (
    <main className="grid items-center lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
      {/* Starts below the logo, as wide pages do */}
      <div className="px-4 py-12 sm:px-6 lg:pr-8 lg:pl-[max(2rem,50vw-var(--container-page)/2+2rem)]">
        <ResultCard
          icon="search"
          title="This page was not found"
          text="The address may be wrong, or the page may have been removed."
          actions={
            <>
              <Button to={ROUTES.HOME}>Go to the home page</Button>
              <Button to={ROUTES.SEARCH} variant="secondary">
                Explore homes
              </Button>
            </>
          }
        />
      </div>
      <SidePicture className="h-[42rem] max-lg:hidden" />
    </main>
  );
}
