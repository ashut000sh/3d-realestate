// Screen:    Listing
// URL:       ROUTES.LISTING  ("/listings/:id")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 6 Listing
// Job:       Photos, price, details, 'Open 3D tour', 'Book viewing', 'Message the seller'.
//
// The first photo fills the window, with the title and the price on it (Gallery.jsx). Below, the home is
// described on the left, and the card with the price and "Book a viewing" stays in view on the right.
// The 3D tour has its own dark room.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { LISTING_STATUS, LISTING_TYPE, VIEW_KIND } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import MortgageCalculator from "../../components/MortgageCalculator.jsx";
import { TypeLabel } from "../../components/ListingCard.jsx";
import Photo from "../../components/Photo.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import SaveButton from "../../components/SaveButton.jsx";
import ShareButton from "../../components/ShareButton.jsx";
import { VerifiedBadge } from "../../components/TrustBadges.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { useGoBack } from "../../hooks/useGoBack.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { getListing } from "../../services/listings.service.js";
import { recordView } from "../../services/stats.service.js";
import { dayAgo } from "../../utils/dates.js";
import { LISTING_TYPE_LABEL, formatPrice, priceParts } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { rememberHome } from "../../utils/recentHomes.js";
import { sampleTourExtras } from "../../utils/sampleTours.js";
import { shareLink, shareText } from "../../utils/shareLink.js";
import { tourPlans, tourPreview } from "../../utils/tourPictures.js";
import Amenities from "./Amenities.jsx";
import ContactBox, { BookingBar, MainAction } from "./ContactBox.jsx";
import Description from "./Description.jsx";
import FloorPlans from "./FloorPlans.jsx";
import Gallery, { GallerySkeleton } from "./Gallery.jsx";
import NearbySection from "./NearbySection.jsx";
import OffMarketNotice from "./OffMarketNotice.jsx";
import Overview from "./Overview.jsx";
import PriceBlock from "./PriceBlock.jsx";
import SectionBar from "./SectionBar.jsx";
import SimilarHomes from "./SimilarHomes.jsx";
import VideoWalkthrough from "./VideoWalkthrough.jsx";

// The home's description, and beside it on computers the card with the price
const BESIDE =
  "wide mt-10 grid gap-x-12 gap-y-10 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_23rem] xl:gap-x-16 xl:grid-cols-[minmax(0,1fr)_25rem]";
const PART = "wide mt-section scroll-mt-24";

// "Jhamsikhel, Lalitpur" already names the district: don't say it twice
const place = ({ address, district }) =>
  address?.includes(district) ? address : [address, district].filter(Boolean).join(", ");

export default function Listing() {
  const { user } = useAuth();
  const { id } = useParams();
  const { state } = useLocation(); // { cover }: the photo of the card that was pressed
  const titleRef = useRef(null);
  const cardRef = useRef(null);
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

  // For "Recently viewed" on the home page. Not the seller's own homes
  const visitor = listing?.status === LISTING_STATUS.LIVE && listing.seller?.id !== user?.id;
  useEffect(() => {
    if (visitor) rememberHome(listing.id);
  }, [visitor, listing?.id]);

  usePageTitle(listing?.title ?? "Home details");

  if (loading) return <ListingSkeleton id={id} cover={state?.cover} />;
  if (error?.status === 404) {
    return (
      <main className="page">
        <ResultCard
          icon="home"
          title="This home was not found"
          text="The listing may have been removed, or the link may be incorrect."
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
    { id: "overview", label: "Overview" },
    listing.amenities?.length > 0 && { id: "amenities", label: "Amenities", wideOnly: true },
    { id: "about", label: "Description" },
    listing.tourUrl && { id: "tour", label: "3D tour" },
    plans.length > 0 && { id: "plans", label: plans.length === 1 ? "Floor plan" : "Floor plans" },
    hasLocation && { id: "location", label: "Location" },
    forSale && { id: "home-loan", label: "Home loan" },
  ].filter(Boolean);

  return (
    <main className="lg:pb-8">
      <Gallery
        key={listing.id}
        listing={listing}
        tourLink={listing.tourUrl && tourLink}
        // Phones and tablets have the bar at the bottom instead
        action={
          <MainAction
            listing={listing}
            isOwner={isOwner}
            variant="secondary"
            size="lg"
            className="border-0! max-lg:hidden"
          />
        }
        top={
          <div className="tour-dark flex flex-wrap items-start justify-between gap-2 pt-1 lg:pt-2">
            <Breadcrumb listing={listing} />
            <div className="flex items-center gap-1 rounded-md bg-void/70 ring-1 ring-white/20 ring-inset empty:hidden">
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
            </div>
          </div>
        }
      >
        <header ref={titleRef}>
          <div className="mb-4 flex flex-wrap items-center gap-2 lg:mb-5">
            <TypeLabel type={listing.type} />
            {listing.tourVerified && <VerifiedBadge kind="tour" />}
            {listing.sellerVerified && <VerifiedBadge kind="seller" />}
            {live && listing.lastConfirmedAt && (
              <Badge tone="success">Confirmed available {dayAgo(listing.lastConfirmedAt)}</Badge>
            )}
          </div>
          <h1 className="headline text-white!">{listing.title}</h1>
          <p className="mt-3 flex items-center gap-2 text-lg font-medium text-white/90 lg:text-xl">
            <Icon name="pin" className="h-5 w-5 text-sun" /> {place(listing)}
          </p>
          <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums lg:text-3xl">
            {priceParts(listing.price, listing.type).amount}
            <span className="text-lg font-normal text-white/85">
              {priceParts(listing.price, listing.type).period}
            </span>
          </p>
        </header>
      </Gallery>

      <SectionBar
        sections={sections}
        titleRef={titleRef}
        cardRef={cardRef}
        price={formatPrice(listing.price, listing.type)}
      >
        <MainAction listing={listing} isOwner={isOwner} variant="sun" />
      </SectionBar>

      <div className={BESIDE}>
        <div className="min-w-0">
          <div className="not-empty:mb-8">
            <OffMarketNotice listing={listing} />
          </div>
          {/* The price stands on the photo; here is what it would cost a month */}
          {forSale && <PriceBlock listing={listing} className="mb-7 lg:hidden" />}
          <Overview listing={listing} className="scroll-mt-24" />

          <Amenities
            key={`amenities-${listing.id}`}
            listing={listing}
            className="mt-12 scroll-mt-24 lg:mt-14"
          />

          <section id="about" aria-labelledby="about-title" className="mt-12 scroll-mt-24 lg:mt-14">
            <h2 id="about-title" className="page-title-sm">
              Description
            </h2>
            <Description key={listing.id} text={listing.description} />
            {!listing.tourUrl && (
              <p className="mt-6 text-muted">A 3D tour of this home is not available yet.</p>
            )}
          </section>
        </div>
        <aside aria-label="Contact" className="self-start lg:sticky lg:top-24" ref={cardRef}>
          <ContactBox key={listing.id} listing={listing} isOwner={isOwner} />
        </aside>
      </div>

      {listing.tourUrl && (
        <section
          id="tour"
          aria-labelledby="tour-title"
          className="mt-section scroll-mt-24 px-2 sm:px-3 lg:px-4"
        >
          <div className="room mx-auto max-w-[120rem] rounded-[2.5rem]!">
            <div className="grid items-center gap-x-12 gap-y-8 p-2 pb-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:gap-x-16 lg:p-4 xl:pr-16">
              {/* The button does the same and has a name: this one is for the mouse */}
              <Link
                to={tourLink}
                tabIndex={-1}
                aria-hidden="true"
                className="group/tour relative block aspect-4/3 overflow-hidden rounded-card bg-ink-soft lg:aspect-16/11"
              >
                <Photo
                  src={mediaUrl(listing.images[0])}
                  {...tourPreview(listing.tourUrl)}
                  alt=""
                  sizes="(min-width: 1024px) 62vw, 100vw"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover/tour:scale-[1.04]"
                />
                <span className="absolute top-1/2 left-1/2 flex h-20 w-20 -translate-1/2 items-center justify-center rounded-full bg-brass text-void shadow-lift transition-transform duration-300 motion-safe:group-hover/tour:scale-110 lg:h-24 lg:w-24">
                  <Icon name="cube" className="h-9 w-9 lg:h-10 lg:w-10" />
                </span>
              </Link>
              <div className="max-lg:px-3 sm:max-lg:px-6">
                <h2 id="tour-title" className="page-title text-white!">
                  See this home in 3D
                </h2>
                <p className="mt-4 max-w-md text-lg text-white/80">
                  Explore every room and measure walls in your browser.
                </p>
                <Button to={tourLink} variant="sun" size="lg" className="mt-8 max-sm:w-full">
                  <Icon name="cube" /> Open 3D tour
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {video && <VideoWalkthrough video={video} poster={videoPoster} className={PART} />}

      {plans.length > 0 && <FloorPlans plans={plans} title={listing.title} />}

      {hasLocation && (
        <div id="location" className={PART}>
          <NearbySection
            key={`map-${listing.id}`}
            listingId={listing.id}
            title={listing.title}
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

      <SimilarHomes key={`similar-${listing.id}`} listing={listing} className={PART} />

      <BookingBar listing={listing} isOwner={isOwner} />
    </main>
  );
}

// "Back" to the page the visitor came from, then where the home stands in the search. Opened with a
// shared link there is nothing to go back to: "Explore" stands there.
function Breadcrumb({ listing }) {
  const home = buildRoute(ROUTES.LISTING, { id: listing.id });
  // The tour and the booking of this home belong to it: "Back" jumps over them
  const { came, link: back } = useGoBack(
    ROUTES.SEARCH,
    (path) => path === home || path.startsWith(`${home}/`),
  );
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-1 rounded-md bg-void/70 px-4 text-sm ring-1 ring-white/20 ring-inset">
        <li>
          <Link
            {...back}
            className="inline-flex h-11 items-center gap-1 font-medium text-white hover:underline"
          >
            {came && <Icon name="chevronLeft" className="-ml-1.5 h-5 w-5" />}
            {came ? "Back" : "Explore"}
          </Link>
        </li>
        <li className="flex items-center gap-1">
          {came ? (
            <span aria-hidden="true" className="mx-2 h-4 w-px bg-white/30" />
          ) : (
            <Icon name="chevronRight" className="h-4 w-4 text-white/60" />
          )}
          <Link
            to={`${ROUTES.SEARCH}?district=${listing.district}`}
            className="inline-flex h-11 min-w-11 items-center font-medium text-white hover:underline"
          >
            {listing.district}
          </Link>
        </li>
        <li className="flex items-center gap-1 text-white/80 max-sm:hidden">
          <Icon name="chevronRight" className="h-4 w-4" />
          {LISTING_TYPE_LABEL[listing.type] ?? listing.type}
        </li>
      </ol>
    </nav>
  );
}

// Same shape as the page, so nothing jumps when the listing arrives. The photo of the pressed card is
// there at once.
function ListingSkeleton({ id, cover }) {
  return (
    <main aria-busy="true">
      <p className="sr-only" role="status">
        Loading this home
      </p>
      <GallerySkeleton id={id} cover={cover} />
      <div className={BESIDE}>
        <div>
          <Skeleton className="h-28 rounded-hero" />
          <Skeleton className="mt-12 h-40 rounded-card" />
        </div>
        <Skeleton className="h-96 rounded-hero max-lg:hidden" />
      </div>
    </main>
  );
}
