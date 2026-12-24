// Screen:    Listing
// URL:       ROUTES.LISTING  ("/listings/:id")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 6 Listing
// Job:       Photos, price, details, 'Open 3D tour', 'Book viewing', 'Message the seller'.
//
// The photos run from edge to edge, then title, price and facts stand in one row. The parts of the
// page follow at full width, below a bar that stays in view with the way to them and the main button.
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LISTING_STATUS, LISTING_TYPE, VIEW_KIND } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import MortgageCalculator from "../../components/MortgageCalculator.jsx";
import Photo from "../../components/Photo.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import SaveButton from "../../components/SaveButton.jsx";
import ShareButton from "../../components/ShareButton.jsx";
import { VerifiedBadge } from "../../components/TrustBadges.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { getListing } from "../../services/listings.service.js";
import { recordView } from "../../services/stats.service.js";
import { dayAgo } from "../../utils/dates.js";
import { LISTING_TYPE_LABEL, formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { sampleTourExtras } from "../../utils/sampleTours.js";
import { shareLink, shareText } from "../../utils/shareLink.js";
import { tourPlans, tourPreview } from "../../utils/tourPictures.js";
import ContactBox, { BookingBar, MainAction } from "./ContactBox.jsx";
import FloorPlans from "./FloorPlans.jsx";
import Gallery, { GALLERY_HEIGHT } from "./Gallery.jsx";
import KeyFacts from "./KeyFacts.jsx";
import NearbySection from "./NearbySection.jsx";
import OffMarketNotice from "./OffMarketNotice.jsx";
import PropertyFacts from "./PropertyFacts.jsx";
import SectionBar from "./SectionBar.jsx";
import VideoWalkthrough from "./VideoWalkthrough.jsx";

// One row on wide screens: the title, then price and facts. Below that the facts go under the title.
const TITLE_ROW =
  "wrap grid gap-x-16 gap-y-6 pb-10 lg:pb-8 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end";
const PART = "wrap mt-section scroll-mt-24";

// "Jhamsikhel, Lalitpur" already names the district: don't say it twice
const place = ({ address, district }) =>
  address?.includes(district) ? address : [address, district].filter(Boolean).join(", ");

export default function Listing() {
  const { user } = useAuth();
  const { id } = useParams();
  const titleRef = useRef(null);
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

  // Count this page view (the server counts each person once a day, and never the owner)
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
  const live = listing.status === LISTING_STATUS.LIVE;
  const tourLink = buildRoute(ROUTES.TOUR, { id: listing.id });
  const plans = tourPlans(listing.tourUrl);
  // A pre-rendered walkthrough video (some sample tours only)
  const { video, videoPoster } = sampleTourExtras(listing.tourUrl);
  const forSale = listing.type === LISTING_TYPE.SALE;

  const sections = [
    { id: "about", label: "Description" },
    { id: "facts", label: "Property facts" },
    listing.tourUrl && { id: "tour", label: "3D tour" },
    plans.length > 0 && { id: "plans", label: plans.length === 1 ? "Floor plan" : "Floor plans" },
    hasLocation && { id: "location", label: "Location" },
    forSale && { id: "home-loan", label: "Home loan" },
  ].filter(Boolean);

  return (
    <main className="lg:pb-section">
      <Gallery
        images={listing.images}
        title={listing.title}
        start={<Breadcrumb listing={listing} />}
      >
        {listing.tourUrl && (
          <Button to={tourLink} variant="ghost" size="sm" className="px-3 max-md:hidden">
            <Icon name="cube" /> Open 3D tour
          </Button>
        )}
        {live && !isOwner && <SaveButton listingId={listing.id} variant="words" />}
        {/* Live homes only, because the preview page (/share/...) only shows live homes */}
        {live && (
          <ShareButton
            url={shareLink(listing.id)}
            text={shareText(listing)}
            title={listing.title}
            variant="words"
          />
        )}
      </Gallery>

      <div className="wrap not-empty:pb-8">
        <OffMarketNotice listing={listing} />
      </div>
      <header ref={titleRef} className={TITLE_ROW}>
        <div className="min-w-0">
          <h1 className="page-title-sm">{listing.title}</h1>
          <p className="mt-2 flex items-center gap-2 text-muted">
            <Icon name="pin" className="h-5 w-5" /> {place(listing)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 empty:hidden xl:mt-3">
            {listing.sampleTour && <Badge tone="primary">Sample tour</Badge>}
            {listing.tourVerified && <VerifiedBadge kind="tour" />}
            {listing.sellerVerified && <VerifiedBadge kind="seller" />}
            {live && listing.lastConfirmedAt && (
              <p className="flex min-h-7 items-center gap-1.5 text-sm">
                <Icon name="check" className="h-4 w-4 text-success" />
                Confirmed available {dayAgo(listing.lastConfirmedAt)}
              </p>
            )}
          </div>
        </div>
        <KeyFacts listing={listing} />
      </header>

      <SectionBar
        sections={sections}
        titleRef={titleRef}
        price={formatPrice(listing.price, listing.type)}
      >
        <MainAction listing={listing} isOwner={isOwner} />
      </SectionBar>

      <section
        id="about"
        aria-labelledby="about-title"
        className="wrap grid scroll-mt-24 gap-x-8 gap-y-10 max-lg:border-t max-lg:border-border max-lg:pt-10 lg:mt-20 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <h2 id="about-title" className="section-title">
            About this home
          </h2>
          <p className="mt-6 max-w-[42rem] text-reading whitespace-pre-line">
            {listing.description || (
              <span className="text-muted">The seller has not written a description yet.</span>
            )}
          </p>
          {!listing.tourUrl && (
            <p className="mt-6 text-muted">There is no 3D tour of this home yet.</p>
          )}
        </div>
        <aside aria-label="Contact" className="lg:col-span-4 lg:col-start-9">
          <ContactBox key={listing.id} listing={listing} isOwner={isOwner} />
        </aside>
      </section>

      <PropertyFacts listing={listing} className={PART} />

      {listing.tourUrl && (
        <section id="tour" aria-labelledby="tour-title" className={PART}>
          <h2 id="tour-title" className="section-title">
            3D tour
          </h2>
          {/* The button below does the same and has a name: this one is for the mouse */}
          <Link
            to={tourLink}
            tabIndex={-1}
            aria-hidden="true"
            className="group/tour mt-8 block aspect-4/3 overflow-hidden rounded-md bg-subtle sm:aspect-16/9 lg:aspect-2/1"
          >
            <Photo
              src={mediaUrl(listing.images[0])}
              {...tourPreview(listing.tourUrl)}
              alt=""
              sizes="(min-width: 1344px) 1280px, 100vw"
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-400 motion-safe:group-hover/tour:scale-[1.02]"
            />
          </Link>
          <div className="mt-6 flex flex-wrap items-start justify-between gap-x-12 gap-y-6">
            <div className="max-w-2xl">
              <p className="text-lg">
                Look around every room and measure walls in your web browser.
              </p>
              {listing.sampleTour && (
                <p className="mt-1 text-muted">
                  This is a sample tour made for demonstration. It is not a scan of a real property.
                </p>
              )}
            </div>
            <Button to={tourLink} variant="secondary" className="max-sm:w-full">
              <Icon name="cube" /> Open 3D tour
            </Button>
          </div>
        </section>
      )}

      {video && <VideoWalkthrough video={video} poster={videoPoster} className={PART} />}

      {plans.length > 0 && (
        <FloorPlans plans={plans} title={listing.title} sample={listing.sampleTour} />
      )}

      {hasLocation && (
        <div id="location" className={PART}>
          <NearbySection
            key={`map-${listing.id}`}
            listingId={listing.id}
            lat={listing.lat}
            lng={listing.lng}
            district={listing.district}
          />
        </div>
      )}

      {forSale && (
        <div className={PART}>
          <MortgageCalculator key={`loan-${listing.id}`} initialPrice={listing.price} />
        </div>
      )}

      <BookingBar listing={listing} isOwner={isOwner} />
    </main>
  );
}

function Breadcrumb({ listing }) {
  return (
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
        <li className="flex items-center gap-1 text-muted">
          <Icon name="chevronRight" className="h-4 w-4" />
          {LISTING_TYPE_LABEL[listing.type] ?? listing.type}
        </li>
      </ol>
    </nav>
  );
}

// Same shape as the page, so nothing jumps when the listing arrives
function ListingSkeleton() {
  return (
    <main aria-busy="true">
      <p className="sr-only" role="status">
        Loading this home
      </p>
      <Skeleton className={`w-full rounded-none ${GALLERY_HEIGHT}`} />
      <div className="wrap flex h-15 items-center justify-between lg:h-17">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className={TITLE_ROW}>
        <div>
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="mt-4 h-5 w-48" />
        </div>
        <Skeleton className="h-20 xl:w-xl" />
      </div>
      <div className="h-18 border-y border-border bg-surface max-lg:hidden" />
      <div className="wrap mt-20 grid gap-8 lg:grid-cols-12">
        <Skeleton className="h-64 lg:col-span-7" />
        <Skeleton className="h-64 lg:col-span-4 lg:col-start-9" />
      </div>
    </main>
  );
}
