// Homes like the one on the page, so that nobody ends in a dead end. Shows nothing if there are none.
// <SimilarHomes listing={listing} className="..." />
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { searchFiltersToQuery } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useNearScreen } from "../../hooks/useNearScreen.js";
import { getSimilarListings } from "../../services/listings.service.js";
import { describeSearch } from "../../utils/describeSearch.js";

export default function SimilarHomes({ listing, className = "" }) {
  const { id, type } = listing;
  const [items, setItems] = useState(null); // null = loading
  const [ref, near] = useNearScreen({ key: id });

  useEffect(() => {
    if (!near) return undefined;
    let cancelled = false;
    getSimilarListings(id)
      .then((found) => !cancelled && setItems(found))
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [near, id]);

  if (items?.length === 0) return null;
  return (
    <section ref={ref} aria-labelledby="similar-title" className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="similar-title" className="page-title-sm">
          Similar homes
        </h2>
        <Link
          to={`${ROUTES.SEARCH}?${searchFiltersToQuery({ type })}`}
          className="link inline-flex min-h-11 items-center gap-1"
        >
          {`See all ${describeSearch({ type }).title.toLowerCase()}`}
          <Icon name="chevronRight" className="h-5 w-5" />
        </Link>
      </div>
      <div
        className="swipe-row mt-6 gap-x-4 gap-y-10 sm:grid-cols-2 lg:mt-8 xl:grid-cols-4"
        aria-busy={!items}
      >
        {items
          ? items.map((home) => <ListingCard key={home.id} listing={home} />)
          : [0, 1, 2, 3].map((i) => <ListingCardSkeleton key={i} />)}
      </div>
    </section>
  );
}
