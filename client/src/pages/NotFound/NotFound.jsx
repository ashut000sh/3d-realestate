// Screen:    NotFound
// URL:       ROUTES.NOT_FOUND  ("*")
// Owner:     M2  (see docs/TEAM.md)
// Wireframe: -
// Job:       404 page with a way back.
import Button from "../../components/Button.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";

export default function NotFound() {
  usePageTitle("Page not found");

  return (
    <main className="page">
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
    </main>
  );
}
