// Screen:    Home
// URL:       ROUTES.HOME  ("/home")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 4 Home
// Job:       What Aawas is, the search bar, homes by type, how tours are made, districts.
//
// Layout rules (from the design pass): every section fills at least one screen
// (100svh minus the 4rem navbar), its heading first; all content sits on the same
// .wrap edges; the hero enters once on load; the one moving moment is WordReveal,
// inside its own section. Nothing fades in on scroll. Every number shown is real data.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import ListingCard, { ListingCardSkeleton } from "../../components/ListingCard.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { searchListings } from "../../services/listings.service.js";
import { formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";

const TABS = [
  { type: LISTING_TYPE.SALE, label: "Buy", plural: "homes for sale" },
  { type: LISTING_TYPE.RENT, label: "Rent", plural: "homes for rent" },
  { type: LISTING_TYPE.SHORT_STAY, label: "Short stay", plural: "short stays" },
];

const STEPS = [
  {
    title: "The owner asks for a scan",
    text: "They list the home and pick a date. Our team visits with a LiDAR scanner.",
  },
  {
    title: "We build the 3D tour",
    text: "Every room is captured true to scale and goes live with the listing.",
  },
  {
    title: "You walk through it",
    text: "Look around, measure a wall, then book a viewing or a stay from the tour.",
  },
];

const DISTRICT_NOTES = {
  Kathmandu: "The capital, from Thamel to Budhanilkantha",
  Lalitpur: "Patan's heritage lanes and quiet suburbs",
  Bhaktapur: "Newari homes near the old city",
  Kaski: "Lakeside living in Pokhara",
  Chitwan: "Space, greenery and jungle lodges",
};

// The real tour screenshot in the hero (public/home/), taken from this listing's tour
const HERO_SHOT = "/home/scan-house-tour.jpg";
const HERO_TOUR_TITLE = "Modern eco house in Jhamsikhel";

// One screen under the 4rem navbar, growing with its content on small screens
const SCREEN = "min-h-[calc(100svh-4rem)]";
const WRAP = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

// Loads listings for a key. `loading` is worked out from the key (not set inside the effect).
function useListings(key, filters) {
  const [state, setState] = useState({ key: null, items: [], total: 0, error: "" });
  useEffect(() => {
    let cancelled = false;
    searchListings({ ...filters, page: 1 })
      .then(
        (data) => !cancelled && setState({ key, items: data.items, total: data.total, error: "" }),
      )
      .catch((err) => !cancelled && setState({ key, items: [], total: 0, error: err.message }));
    return () => {
      cancelled = true;
    };
    // key describes the filters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const fresh = state.key === key;
  return {
    items: fresh ? state.items : [],
    total: fresh ? state.total : 0,
    error: fresh ? state.error : "",
    loading: !fresh,
  };
}

// Live homes per district (null until loaded)
function useDistrictCounts() {
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      DISTRICTS.map((district) =>
        searchListings({ district, page: 1 })
          .then((data) => data.total)
          .catch(() => null),
      ),
    ).then((totals) => {
      if (!cancelled) setCounts(Object.fromEntries(DISTRICTS.map((d, i) => [d, totals[i]])));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return counts;
}

export default function Home() {
  const [tab, setTab] = useState(LISTING_TYPE.SALE);
  const featured = useListings(`tab:${tab}`, { type: tab });
  const all = useListings("all", {});
  const districtCounts = useDistrictCounts();

  // Photos below come from homes NOT in the grid above, so no picture shows twice
  // Full rows only (3 or 6), so no row is half empty
  const gridItems = featured.items.slice(0, featured.items.length >= 6 ? 6 : 3);
  const shownIds = new Set(gridItems.map((l) => l.id));
  const withPhoto = all.items.filter((l) => l.coverImageUrl && !shownIds.has(l.id));
  const heroTour = all.items.find((l) => l.title.startsWith(HERO_TOUR_TITLE));
  const stepsHome = withPhoto[0];
  const tourPicks = withPhoto.filter((l) => l.hasTour && l !== stepsHome).slice(0, 2);

  usePageTitle(null);

  return (
    <main>
      <Hero total={all.loading ? null : all.total} heroTour={heroTour} />

      {/* ---------- Homes by type ---------- */}
      <section className={`${SCREEN} py-16 sm:py-20`} aria-labelledby="homes-title">
        <div className={WRAP}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="homes-title" className="page-title">
              Homes on Aawas right now
            </h2>
            <div
              role="tablist"
              aria-label="Listing type"
              className="flex gap-1 rounded-2xl border border-border bg-surface p-1"
            >
              {TABS.map((t) => (
                <button
                  key={t.type}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.type}
                  onClick={() => setTab(t.type)}
                  className={`min-h-11 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.97] ${
                    tab === t.type ? "bg-primary text-white shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8">
            {featured.loading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <ListingCardSkeleton key={i} />
                ))}
              </div>
            ) : featured.error ? (
              <EmptyState
                icon="alert"
                tone="danger"
                title="Couldn't load listings"
                text={featured.error}
              />
            ) : featured.items.length === 0 ? (
              <EmptyState
                icon="home"
                title="No listings here yet"
                text="Try another tab, or check back soon."
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {gridItems.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </div>

          <div className="mt-8">
            <Button to={`${ROUTES.SEARCH}?type=${tab}`} variant="secondary">
              See all {TABS.find((t) => t.type === tab).plural}
              <Icon name="arrowRight" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* ---------- The moment: one statement, lit word by word as it scrolls past ---------- */}
      <section
        className={`${SCREEN} flex items-center bg-sand/60 py-20`}
        aria-labelledby="statement-title"
      >
        <div className={WRAP}>
          <WordReveal
            id="statement-title"
            text="Measure the bedroom from your sofa. Visit only the homes that fit."
          />
        </div>
      </section>

      {/* ---------- How a home gets its tour ---------- */}
      <section className={`${SCREEN} flex items-center py-16 sm:py-20`} aria-labelledby="how-title">
        <div className={`${WRAP} grid items-center gap-10 lg:grid-cols-2 lg:gap-16`}>
          <div className="lg:order-2">
            <h2 id="how-title" className="page-title">
              How a home gets its 3D tour
            </h2>
            <ol className="mt-10 space-y-8">
              {STEPS.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[3rem_1fr] gap-4">
                  <span className="display flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-xl text-accent">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-lg font-semibold text-ink">{step.title}</span>
                    <span className="mt-1 block leading-relaxed text-muted">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-10">
              <Button to={ROUTES.SCAN_REQUEST}>
                List your home <Icon name="arrowRight" className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <PhotoLink listing={stepsHome} className="aspect-[4/3] lg:order-1 lg:aspect-[4/5]" />
        </div>
      </section>

      {/* ---------- Tours to open now ---------- */}
      {tourPicks.length > 0 && (
        <section
          className={`${SCREEN} flex items-center bg-ink py-16 text-white sm:py-20`}
          aria-labelledby="tours-title"
        >
          <div className={WRAP}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="tours-title" className="display text-3xl sm:text-4xl">
                Two 3D tours you can open now
              </h2>
              <Button to={ROUTES.SEARCH} variant="gold">
                Explore all homes <Icon name="arrowRight" className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {tourPicks.map((listing) => (
                <Link
                  key={listing.id}
                  to={buildRoute(ROUTES.TOUR, { id: listing.id })}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-[24px] bg-primary/30 transition duration-300 hover:-translate-y-0.5"
                >
                  <Photo
                    src={mediaUrl(listing.coverImageUrl)}
                    alt={listing.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                  <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-4">
                    <span className="min-w-0">
                      <span className="display block truncate text-2xl">{listing.title}</span>
                      <span className="text-sm text-white/75">
                        {listing.district} · {formatPrice(listing.price, listing.type)}
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-ink transition group-hover:gap-2.5">
                      <Icon name="cube" className="h-4 w-4" /> Open tour
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Districts, set large ---------- */}
      <section className={`${SCREEN} py-16 sm:py-20`} aria-labelledby="districts-title">
        <div className={WRAP}>
          <h2 id="districts-title" className="page-title">
            Homes by district
          </h2>
          <ul className="mt-10 border-b border-border">
            {DISTRICTS.map((d) => {
              const count = districtCounts?.[d];
              return (
                <li key={d} className="border-t border-border">
                  <Link
                    to={`${ROUTES.SEARCH}?district=${d}`}
                    className="group grid items-center gap-x-6 gap-y-1 py-6 sm:grid-cols-[minmax(0,16rem)_1fr_auto] sm:py-7"
                  >
                    <span className="display text-3xl text-ink sm:text-5xl">
                      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-bottom-left bg-no-repeat pb-1 transition-[background-size] duration-300 group-hover:bg-[length:100%_2px]">
                        {d}
                      </span>
                    </span>
                    <span className="text-muted">{DISTRICT_NOTES[d]}</span>
                    <span className="flex items-center gap-3 text-sm font-semibold text-primary">
                      {typeof count === "number" && `${count} ${count === 1 ? "home" : "homes"}`}
                      <Icon
                        name="arrowRight"
                        className="h-5 w-5 transition group-hover:translate-x-1"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ---------- Close: for owners ---------- */}
      <section
        className={`${SCREEN} flex items-center bg-primary py-20 text-white`}
        aria-labelledby="owners-title"
      >
        <div className={WRAP}>
          <h2 id="owners-title" className="display max-w-4xl text-4xl leading-[1.05] sm:text-6xl">
            List your home for free. We scan it and build the 3D tour.
          </h2>
          <p className="mt-6 max-w-xl text-lg text-white/75">
            Buyers walk through before they call, so the viewings you book are with people who
            already like the place.
          </p>
          <div className="mt-10">
            <Button to={ROUTES.SCAN_REQUEST} variant="gold" size="lg">
              List your home <Icon name="arrowRight" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}

// ---- Hero ------------------------------------------------------------------------------

function Hero({ total, heroTour }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [searchType, setSearchType] = useState(LISTING_TYPE.SALE);
  const [district, setDistrict] = useState("");

  function handleSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    params.set("type", searchType);
    if (district) params.set("district", district);
    navigate(`${ROUTES.SEARCH}?${params}`);
  }

  const shot = (
    <img
      src={HERO_SHOT}
      alt="The 3D tour of the modern eco house in Jhamsikhel, Lalitpur, with its Measure, Floors and Walk tools"
      width="1920"
      height="1290"
      fetchPriority="high"
      className="aspect-[2/1] w-full object-cover transition duration-500 group-hover:scale-[1.02] lg:aspect-[1920/1290]"
    />
  );
  const frameClass =
    "group block overflow-hidden rounded-[20px] bg-[#dfe8f3] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)] ring-1 ring-white/10 transition duration-300";

  return (
    <section
      className="grain relative overflow-hidden bg-ink text-white"
      aria-labelledby="hero-title"
    >
      <div className="absolute top-1/3 right-0 h-[40rem] w-[40rem] translate-x-1/3 rounded-full bg-primary/50 blur-3xl" />
      <div
        className={`${WRAP} relative grid ${SCREEN} items-center gap-8 py-8 lg:grid-cols-2 lg:gap-12 lg:py-12`}
      >
        <div className="animate-fade-up">
          <p className="eyebrow text-accent">3D home tours · Nepal</p>
          <h1
            id="hero-title"
            className="display mt-4 text-[2.5rem] leading-[1.05] sm:text-5xl xl:text-[4rem]"
          >
            Homes in Nepal you can walk through before you visit
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">
            Buy, rent or book a short stay in Kathmandu, Lalitpur, Bhaktapur, Pokhara and Chitwan.
            Look around every room and measure it from your phone.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-7 max-w-2xl rounded-3xl bg-white p-2 text-text shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]"
          >
            <div className="flex gap-1 p-1" role="tablist" aria-label="What are you looking for">
              {TABS.map((t) => (
                <button
                  key={t.type}
                  type="button"
                  role="tab"
                  aria-selected={searchType === t.type}
                  onClick={() => setSearchType(t.type)}
                  className={`min-h-11 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.97] ${
                    searchType === t.type
                      ? "bg-ink text-white"
                      : "text-muted hover:bg-sand hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2 p-1 sm:flex-row">
              <label className="relative flex-1">
                <span className="sr-only">Area or title</span>
                <Icon
                  name="search"
                  className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Area, e.g. Lakeside"
                  className="h-13 w-full rounded-2xl bg-sand/70 pr-4 pl-12 text-[15px] outline-none placeholder:text-muted/80 focus:bg-white focus:ring-2 focus:ring-primary/20"
                />
              </label>
              <label className="relative sm:w-44">
                <span className="sr-only">District</span>
                <Icon
                  name="pin"
                  className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted"
                />
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="h-13 w-full appearance-none rounded-2xl bg-sand/70 pr-4 pl-12 text-[15px] outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Anywhere</option>
                  {DISTRICTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" size="lg" className="rounded-2xl">
                Search homes
              </Button>
            </div>
          </form>

          {/* The hard fact: real numbers from the API */}
          <p className="mt-6 flex items-center gap-2 text-sm text-white/70" data-testid="hero-fact">
            <Icon name="cube" className="h-4 w-4 shrink-0 text-accent" />
            {total === null ? (
              <span className="inline-block h-4 w-56 rounded bg-white/10" aria-hidden="true" />
            ) : (
              <span>
                <strong className="font-semibold text-white">
                  {total} {total === 1 ? "home" : "homes"}
                </strong>{" "}
                live now, each with its own 3D tour. No app needed.
              </span>
            )}
          </p>
        </div>

        {/* The product itself: a real 3D tour screen */}
        <div className="animate-scale-in [animation-delay:120ms]">
          {heroTour ? (
            <Link
              to={buildRoute(ROUTES.TOUR, { id: heroTour.id })}
              aria-label={`Open the 3D tour of ${heroTour.title}`}
              className={`${frameClass} hover:-translate-y-0.5`}
            >
              {shot}
            </Link>
          ) : (
            <div className={frameClass}>{shot}</div>
          )}
        </div>
      </div>
    </section>
  );
}

// ---- A linked photograph of a real home ----------------------------------------------------

function PhotoLink({ listing, className }) {
  const frame = `group block overflow-hidden rounded-[24px] bg-sand ${className}`;
  if (!listing) return <div className={`${frame} skeleton`} aria-hidden="true" />;
  return (
    <Link
      to={buildRoute(ROUTES.LISTING, { id: listing.id })}
      aria-label={listing.title}
      className={`${frame} transition duration-300 hover:-translate-y-0.5`}
    >
      <Photo
        src={mediaUrl(listing.coverImageUrl)}
        alt={listing.title}
        loading="lazy"
        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
      />
    </Link>
  );
}

// ---- The moment ------------------------------------------------------------------------
// Words go from faint to full ink as the statement crosses the screen. Only this section
// reacts to scrolling. With "reduce motion" on, every word is lit from the start.

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function WordReveal({ id, text }) {
  const words = text.split(" ");
  const ref = useRef(null);
  const [lit, setLit] = useState(() => (prefersReducedMotion() ? words.length : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the statement's top reaches 85% of the screen, 1 when its middle reaches 60%,
      // so it is fully lit by the time its section fills the screen
      const progress = (vh * 0.85 - top) / (vh * 0.25 + height / 2);
      const next = Math.round(Math.min(1, Math.max(0, progress)) * words.length);
      setLit((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [words.length]);

  return (
    <h2
      id={id}
      ref={ref}
      aria-label={text}
      className="display max-w-5xl text-4xl leading-[1.12] sm:text-6xl lg:text-7xl"
    >
      {words.map((word, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`transition-colors duration-300 ${i < lit ? "text-ink" : "text-ink/15"}`}
        >
          {word}{" "}
        </span>
      ))}
    </h2>
  );
}
