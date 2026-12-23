// Screen:    Listing
// URL:       ROUTES.LISTING  ("/listings/:id")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 6 Listing
// Job:       Photos, price, details, 'Open 3D tour', 'Book viewing', 'Message the seller'.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LISTING_TYPE, VIEW_KIND } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import MortgageCalculator from "../../components/MortgageCalculator.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import { VerifiedBadge } from "../../components/TrustBadges.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { getListing } from "../../services/listings.service.js";
import { recordView } from "../../services/stats.service.js";
import { LISTING_TYPE_LABEL } from "../../utils/formatPrice.js";
import { sampleTourExtras } from "../../utils/sampleTours.js";
import ContactBox, { BookingBar } from "./ContactBox.jsx";
import Gallery from "./Gallery.jsx";
import KeyFacts from "./KeyFacts.jsx";
import NearbySection from "./NearbySection.jsx";

// Laptops: the details on the left, the contact box on the right beside all of them.
// Phones: photos, title and facts, contact box, then the rest.
const COLUMNS = "mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-12";
const BOX_COLUMN = "lg:col-start-2 lg:row-span-2 lg:row-start-1";

// "Jhamsikhel, Lalitpur" already names the district: don't say it twice
const place = ({ address, district }) =>
  address?.includes(district) ? address : [address, district].filter(Boolean).join(", ");

export default function Listing() {
  const { user } = useAuth();
  const { id } = useParams();
  const [attempt, setAttempt] = useState(0); // "Try again" adds one
  // loadedKey = which listing the data/error belong to. While it differs from the current one
  // we are loading (worked out here, not set inside the effect).
  const key = `${id}-${attempt}`;
  const [loaded, setLoaded] = useState({ loadedKey: null, listing: null, error: null });
  const { listing, error } = loaded; // error: { status, message }
  const loading = loaded.loadedKey !== key;

  useEffect(() => {
    let cancelled = false;
    getListing(id)
      .then((data) => !cancelled && setLoaded({ loadedKey: key, listing: data, error: null }))
      .catch((err) => !cancelled && setLoaded({ loadedKey: key, listing: null, error: err }));
    return () => {
      cancelled = true;
    };
  }, [id, key]);

  // Seller stats: count this page view (the server ignores repeats within the hour and the owner)
  useEffect(() => {
    recordView(id, VIEW_KIND.PAGE);
  }, [id]);

  usePageTitle(listing?.title ?? "Home details");

  if (loading) return <ListingSkeleton />;
  if (error?.status === 404) {
    return (
      <main className="page">
        <ResultCard
          icon="home"
          title="This home was not found"
          text="The listing may have been removed, or the link may be wrong."
          actions={<Button to={ROUTES.SEARCH}>Explore other homes</Button>}
        />
      </main>
    );
  }
  if (error) {
    return (
      <main className="page">
        <ErrorState
          title="This home could not be loaded"
          text={error.message}
          onRetry={() => setAttempt((n) => n + 1)}
          action={
            <Button to={ROUTES.SEARCH} variant="secondary">
              Explore other homes
            </Button>
          }
        />
      </main>
    );
  }

  // The seller looking at their own listing manages it instead of booking or writing
  const isOwner = Boolean(user && listing.seller && user.id === listing.seller.id);
  const hasLocation = typeof listing.lat === "number" && typeof listing.lng === "number";
  const tourLink = buildRoute(ROUTES.TOUR, { id: listing.id });
  // A pre-rendered walkthrough video (some sample tours only)
  const { video, videoPoster } = sampleTourExtras(listing.tourUrl);

  return (
    <main className="page sm:pt-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-x-1 text-sm">
          <li>
            <Link to={ROUTES.SEARCH} className="link inline-flex h-11 items-center">
              Explore
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <Icon name="chevronRight" className="h-4 w-4 text-muted" />
            <Link
              to={`${ROUTES.SEARCH}?district=${listing.district}`}
              className="link inline-flex h-11 items-center"
            >
              {listing.district}
            </Link>
          </li>
        </ol>
      </nav>

      <Gallery
        images={listing.images}
        title={listing.title}
        action={
          listing.tourUrl && (
            <Button to={tourLink} variant="secondary">
              <Icon name="cube" /> Open 3D tour
            </Button>
          )
        }
      />

      <div className={COLUMNS}>
        <header className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{LISTING_TYPE_LABEL[listing.type] ?? listing.type}</Badge>
            {listing.sampleTour && <Badge tone="primary">Sample tour</Badge>}
            {listing.tourVerified && <VerifiedBadge kind="tour" />}
            {listing.sellerVerified && <VerifiedBadge kind="seller" />}
          </div>
          <h1 className="page-title mt-3">{listing.title}</h1>
          <p className="mt-2 mb-6 flex items-center gap-2 text-muted">
            <Icon name="pin" /> {place(listing)}
          </p>
          <KeyFacts listing={listing} />
        </header>

        <aside aria-label="Contact and booking" className={BOX_COLUMN}>
          <div className="lg:sticky lg:top-under-header">
            <ContactBox key={listing.id} listing={listing} isOwner={isOwner} />
          </div>
        </aside>

        <div className="min-w-0 space-y-10">
          {listing.description && (
            <section aria-labelledby="about-title">
              <h2 id="about-title" className="section-title">
                About this home
              </h2>
              <p className="mt-3 max-w-prose whitespace-pre-line">{listing.description}</p>
            </section>
          )}

          {listing.tourUrl && (
            <section aria-labelledby="tour-title">
              <h2 id="tour-title" className="section-title">
                3D tour
              </h2>
              <div className="card mt-3 flex flex-wrap items-center gap-4">
                <Icon name="cube" className="h-8 w-8 text-primary" />
                <p className="min-w-0 flex-1 basis-60">
                  Look around every room and measure walls in your web browser.
                  {listing.sampleTour && (
                    <span className="mt-1 block text-sm text-muted">
                      This is a sample tour made for demonstration. It is not a scan of a real
                      property.
                    </span>
                  )}
                </p>
                <Button to={tourLink} variant="secondary">
                  Open 3D tour
                </Button>
              </div>
            </section>
          )}

          {video && (
            <section aria-labelledby="video-title">
              <h2 id="video-title" className="section-title">
                Video walkthrough
              </h2>
              <video
                className="mt-3 aspect-video w-full rounded-card bg-ink object-cover"
                src={video}
                poster={videoPoster}
                controls
                preload="none"
                playsInline
              />
            </section>
          )}

          {hasLocation && (
            <NearbySection
              key={`map-${listing.id}`}
              listingId={listing.id}
              lat={listing.lat}
              lng={listing.lng}
              district={listing.district}
            />
          )}

          {listing.type === LISTING_TYPE.SALE && (
            <MortgageCalculator key={`loan-${listing.id}`} initialPrice={listing.price} />
          )}
        </div>
      </div>

      {!isOwner && <BookingBar listing={listing} />}
    </main>
  );
}

// Same shape as the page, so nothing jumps when the listing arrives
function ListingSkeleton() {
  return (
    <main className="page sm:pt-6" aria-busy="true">
      <p className="sr-only" role="status">
        Loading this home
      </p>
      <Skeleton className="my-3 h-5 w-40" />
      <Skeleton className="aspect-4/3 md:aspect-auto md:h-96 lg:h-[28.75rem]" />
      <div className={COLUMNS}>
        <div>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="mt-3 h-10 w-3/4" />
          <Skeleton className="mt-3 h-5 w-48" />
          <Skeleton className="mt-6 h-24" />
        </div>
        <Skeleton className={`h-96 ${BOX_COLUMN}`} />
        <Skeleton className="h-40" />
      </div>
    </main>
  );
}
