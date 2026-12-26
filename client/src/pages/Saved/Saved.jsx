// Screen:    Saved
// URL:       ROUTES.SAVED  ("/saved")
// Job:       The homes the user saved with the heart button, and their saved searches
//            (SavedSearches.jsx). Logged-in users only.
import Button from "../../components/Button.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import TourNote from "../../components/TourNote.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useSaved } from "../../hooks/useSaved.js";
import { getSaved } from "../../services/saved.service.js";
import SavedSearches from "./SavedSearches.jsx";

const GRID = "grid gap-4 sm:grid-cols-2 lg:gap-5 xl:grid-cols-3";

export default function Saved() {
  usePageTitle("Saved homes");
  const { ids } = useSaved();
  const saved = useLoad(getSaved);
  // A home that is un-saved here goes away at once
  const homes = {
    ...saved,
    data: saved.data?.filter((listing) => ids.has(listing.id)) ?? null,
  };

  return (
    <main>
      <PageHeader title="Saved homes" text="The homes you want to come back to." />
      <LoadState
        of={homes}
        errorTitle="Your saved homes could not be loaded"
        waiting={
          <div className={GRID}>
            <ListingCardSkeleton />
            <ListingCardSkeleton />
            <ListingCardSkeleton />
          </div>
        }
        empty={
          <EmptyState
            icon="heart"
            title="You have not saved a home yet"
            text="Press the heart on any home to keep it here."
            action={<Button to={ROUTES.SEARCH}>Explore homes</Button>}
          />
        }
      >
        {(items) => (
          <>
            <TourNote homes={items} className="mb-6" />
            <div className={GRID}>
              {items.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </>
        )}
      </LoadState>
      <SavedSearches />
    </main>
  );
}
