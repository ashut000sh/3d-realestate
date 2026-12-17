// The Tour screen for a photo walkthrough (photoTour.js): the photo fills the screen, with the
// room you are in, Back / Next through the tour, a strip of every stop, the info card and, when the
// tour has a floor plan, a small map of where each photo was taken (PhotoMap). A tour with a 3D
// model also gets Inside / Dollhouse / Floor plan views, like a scanned tour.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LISTING_STATUS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import ShareButton from "../../components/ShareButton.jsx";
import { formatPrice } from "../../utils/formatPrice.js";
import { shareLink, shareText } from "../../utils/shareLink.js";
import PhotoMap from "./PhotoMap.jsx";
import { PhotoTour } from "./photoTour.js";

export default function PhotoTourScreen({ listing, url, backTo }) {
  const containerRef = useRef(null);
  const tourRef = useRef(null);
  const stripRef = useRef(null);
  const [state, setState] = useState("loading"); // loading | ready | error
  const [tour, setTour] = useState(null);
  const [here, setHere] = useState(null); // { id, name, room, index, count, moving }
  const [info, setInfo] = useState(null);
  const [showHelp, setShowHelp] = useState(true);
  const [mode, setMode] = useState("inside"); // inside | dollhouse | plan

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const viewer = new PhotoTour(containerRef.current, {
      onLoaded: (data) => {
        setTour(data);
        setState("ready");
      },
      onError: () => setState((now) => (now === "ready" ? now : "error")),
      onChange: setHere,
      onInfo: setInfo,
      onMode: setMode,
    });
    viewer.load(url);
    tourRef.current = viewer;
    return () => {
      viewer.destroy();
      tourRef.current = null;
    };
  }, [url]);

  // The help card goes away by itself after a while
  useEffect(() => {
    if (state !== "ready") return undefined;
    const timer = setTimeout(() => setShowHelp(false), 7000);
    return () => clearTimeout(timer);
  }, [state]);

  // Keyboard: arrows / Space walk through the tour, Escape closes the card
  useEffect(() => {
    function onKey(event) {
      if (event.target.closest?.("input, textarea")) return;
      if (event.key === "Escape") setInfo(null);
      else if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault();
        tourRef.current?.step(1);
      } else if (event.key === "ArrowLeft") tourRef.current?.step(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Keep the current stop in view in the strip
  useEffect(() => {
    stripRef.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [here?.id]);

  function go(id) {
    setShowHelp(false);
    tourRef.current?.go(id);
  }

  function step(direction) {
    setShowHelp(false);
    tourRef.current?.step(direction);
  }

  function changeMode(next) {
    setShowHelp(false);
    tourRef.current?.setMode(next);
  }

  const inside = mode === "inside";
  const VIEWS = [
    { id: "inside", label: "Inside", icon: "walk" },
    { id: "dollhouse", label: "Dollhouse", icon: "cube" },
    { id: "plan", label: "Floor plan", icon: "map" },
  ];

  const base = url.slice(0, url.lastIndexOf("/") + 1);

  return (
    <main className="tour-ui fixed inset-0 overflow-hidden bg-[#0e1714] text-white">
      <div
        ref={containerRef}
        className="absolute inset-0"
        onPointerDown={() => setShowHelp(false)}
      />

      {state !== "ready" && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0e1714]">
          {state === "error" ? (
            <>
              <Icon name="alert" className="h-10 w-10 text-accent" />
              <p className="display mt-4 text-2xl">We couldn't open this tour</p>
              <p className="mt-2 max-w-sm text-center text-white/60">
                The tour's photos are missing. Please try again later.
              </p>
              <Button to={backTo} variant="gold" className="mt-6">
                Back to the property
              </Button>
            </>
          ) : (
            <>
              <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
              <p className="mt-4 text-white/70">Opening the walkthrough…</p>
            </>
          )}
        </div>
      )}

      {/* Top bar (as on the 3D tour) */}
      {listing && (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-5">
          <Link
            to={backTo}
            className="glass pointer-events-auto flex items-center gap-3 rounded-2xl py-2 pr-4 pl-2 transition hover:bg-white/15"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
              <Icon name="arrowLeft" className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block max-w-[52vw] truncate text-sm font-semibold sm:max-w-md">
                {listing.title}
              </span>
              <span className="block text-xs text-white/60">
                {listing.district} · {formatPrice(listing.price, listing.type)}
              </span>
            </span>
          </Link>
          <div className="pointer-events-auto flex items-center gap-2">
            <span className="glass hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold md:flex">
              <span className="h-2 w-2 rounded-full bg-accent" />{" "}
              {tour?.model ? "3D walkthrough" : "Photo walkthrough"}
            </span>
            {listing.status === LISTING_STATUS.LIVE && (
              <ShareButton
                variant="glass"
                url={shareLink(listing.id, { tour: true })}
                text={shareText(listing)}
                title={`${listing.title} · walkthrough`}
              />
            )}
          </div>
        </header>
      )}

      {/* Where you are */}
      {here && state === "ready" && (
        <div className="pointer-events-none absolute top-20 left-1/2 z-20 -translate-x-1/2 text-center sm:top-6">
          <p className="glass inline-flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold whitespace-nowrap">
            <Icon name="walk" className="h-4 w-4 shrink-0 text-accent" />
            <span className="truncate">
              {here.moving
                ? `Walking to ${here.name}`
                : inside
                  ? `${here.room} · ${here.name}`
                  : `${mode === "plan" ? "Floor plan" : "Dollhouse"} · tap a circle to go in`}
            </span>
          </p>
        </div>
      )}

      {/* Floor plan with where you are */}
      {tour?.map && state === "ready" && inside && (
        <PhotoMap tour={tour} base={base} current={here?.id} onGo={go} />
      )}

      {/* First-time help */}
      {showHelp && state === "ready" && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 justify-center px-6">
          <p className="glass max-w-sm animate-fade-up rounded-2xl px-5 py-4 text-center text-sm text-white/90">
            {tour?.model ? (
              <>
                Drag to look around and turn. Tap a{" "}
                <span className="font-semibold">circle on the floor</span> to walk there, or an{" "}
                <span className="font-semibold">i</span> to learn about a detail.
              </>
            ) : (
              <>
                Move or drag to look around. Tap a{" "}
                <span className="font-semibold text-accent">gold circle</span> to walk there, or an{" "}
                <span className="font-semibold">i</span> to learn about a detail.
              </>
            )}
          </p>
        </div>
      )}

      {/* Bottom: Back / Next and every stop */}
      {tour && (
        <nav
          aria-label="Stops of the walkthrough"
          className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 bg-gradient-to-t from-black/75 to-transparent px-3 pt-10 pb-3 sm:px-5 md:flex-row md:items-end md:gap-4"
        >
          {tour.model && (
            <div
              role="group"
              aria-label="View"
              className="glass flex shrink-0 self-center rounded-xl p-1 md:self-end"
            >
              {VIEWS.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => changeMode(view.id)}
                  aria-pressed={mode === view.id}
                  aria-label={view.label}
                  title={view.label}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                    mode === view.id ? "bg-white text-ink" : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <Icon name={view.icon} className="h-4 w-4" />
                  <span className="hidden sm:inline">{view.label}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex shrink-0 items-center justify-center gap-2 md:pb-0.5">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous stop"
              className="glass flex h-11 w-11 items-center justify-center rounded-xl transition hover:bg-white/15"
            >
              <Icon name="chevronLeft" className="h-5 w-5" />
            </button>
            <p className="min-w-20 text-center text-sm text-white/80">
              {here ? `${here.index + 1} of ${here.count}` : ""}
            </p>
            <Button variant="gold" onClick={() => step(1)} aria-label="Next stop">
              Next
              <Icon name="chevronRight" className="h-5 w-5" />
            </Button>
          </div>
          <ol
            ref={stripRef}
            className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none]"
          >
            {tour.views.map((view, index) => {
              const current = here?.id === view.id;
              const firstOfRoom = index === 0 || tour.views[index - 1].room !== view.room;
              return (
                <li
                  key={view.id}
                  className={`flex shrink-0 flex-col gap-1 ${firstOfRoom && index > 0 ? "ml-2" : ""}`}
                >
                  {/* The room's name over its first photo */}
                  <span className="h-4 w-0 overflow-visible text-[11px] font-semibold tracking-wide whitespace-nowrap text-white/70 uppercase">
                    {firstOfRoom ? view.room : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => go(view.id)}
                    aria-current={current}
                    aria-label={`${view.room}: ${view.name}`}
                    title={view.name}
                    className={`relative h-14 w-24 overflow-hidden rounded-lg ring-2 transition sm:h-16 sm:w-28 ${
                      current ? "ring-accent" : "ring-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={base + view.thumb}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* Info card */}
      {info && (
        <div
          className="absolute inset-0 z-40 flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={() => setInfo(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={info.title}
            className="w-full max-w-md animate-fade-up overflow-hidden rounded-2xl bg-ink shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            {info.image && (
              <img src={info.image} alt={info.title} className="aspect-video w-full object-cover" />
            )}
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="display text-2xl">{info.title}</h2>
                <button
                  type="button"
                  onClick={() => setInfo(null)}
                  aria-label="Close"
                  className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <Icon name="x" className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-2 text-white/75">{info.text}</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
