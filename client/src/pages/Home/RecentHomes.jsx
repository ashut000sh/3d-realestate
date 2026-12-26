// "Recently viewed" on the home page, for people who come back: the last homes they opened, in one row.
// Shows nothing for new visitors. The list lives in this browser only (utils/recentHomes.js); homes that
// are no longer live are left out by the API.
import { useEffect, useState } from "react";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import { useNearScreen } from "../../hooks/useNearScreen.js";
import { getListingsByIds } from "../../services/listings.service.js";
import { forgetHomes, recentHomes } from "../../utils/recentHomes.js";

export default function RecentHomes() {
  const [ids, setIds] = useState(recentHomes);
  const [homes, setHomes] = useState(null); // null = loading
  const [ref, near] = useNearScreen();

  useEffect(() => {
    if (!near || ids.length === 0) return undefined;
    let cancelled = false;
    getListingsByIds(ids)
      .then((found) => !cancelled && setHomes(found))
      .catch(() => !cancelled && setHomes([]));
    return () => {
      cancelled = true;
    };
  }, [near, ids]);

  function clear() {
    forgetHomes();
    setIds([]);
  }

  if (ids.length === 0 || homes?.length === 0) return null;
  return (
    <section ref={ref} aria-labelledby="recent-title" className="wide mt-section">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="recent-title" className="page-title">
          Recently viewed
        </h2>
        <button type="button" onClick={clear} className="link min-h-11">
          Clear the list
        </button>
      </div>
      <div
        // One row: four on computers, two on tablets, all of them to swipe on phones
        className="swipe-row mt-6 gap-x-4 sm:grid-cols-2 sm:max-lg:[&>*:nth-child(n+3)]:hidden lg:mt-8 lg:grid-cols-4 lg:gap-x-6 lg:[&>*:nth-child(n+5)]:hidden"
        aria-busy={!homes}
      >
        {homes
          ? homes.map((home) => <ListingCard key={home.id} listing={home} />)
          : ids.slice(0, 4).map((id) => <ListingCardSkeleton key={id} />)}
      </div>
    </section>
  );
}
