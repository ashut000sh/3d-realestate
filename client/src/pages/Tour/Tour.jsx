// Screen:    Tour
// URL:       ROUTES.TOUR  ("/listings/:id/tour")
// Owner:     M1  (see docs/TEAM.md)
// Wireframe: 6-7 3D Tour + Measure
// Job:       Full-screen 3D viewer of the LiDAR scan + measure tool.
//
// The 3D work is in TourViewer.js. This file loads the listing and draws the buttons on top.
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Logo from "../../components/Logo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { getListing } from "../../services/listings.service.js";
import { recordView } from "../../services/stats.service.js";
import { VIEW_KIND } from "@realestate/shared";
import { formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { sampleTourExtras } from "../../utils/sampleTours.js";
import { TourViewer, formatLength } from "./TourViewer.js";
import PanoMap from "./PanoMap.jsx";
import PhotoTourScreen from "./PhotoTourScreen.jsx";
import { isPhotoTour } from "./photoTour.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import ShareButton from "../../components/ShareButton.jsx";
import { shareLink, shareText } from "../../utils/shareLink.js";
import { LISTING_STATUS } from "@realestate/shared";

// Uploaded tours live on the API server (/uploads/tours/...). Anything else that starts
// with "/" (like the seed data's /test-tour.glb) is a file in client/public on this site.
function tourFileUrl(tourUrl) {
  if (tourUrl.startsWith("/uploads/")) return mediaUrl(tourUrl);
  return tourUrl;
}

function ToolButton({ active, onClick, icon, label, ariaLabel, disabled, hint }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      aria-label={ariaLabel ?? label}
      disabled={disabled}
      title={hint}
      className={`flex flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 md:min-w-20 md:px-3 ${
        active
          ? "bg-accent text-ink"
          : "text-white/80 enabled:hover:bg-white/10 enabled:hover:text-white"
      }`}
    >
      <Icon name={icon} className="h-5 w-5" />
      {label}
    </button>
  );
}

// On-screen joystick for walking on touch screens. onMove(x, y): -1..1, y = forward.
const JOYSTICK_RADIUS = 44; // px the knob can travel

function Joystick({ onMove }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  function follow(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > JOYSTICK_RADIUS) {
      dx *= JOYSTICK_RADIUS / length;
      dy *= JOYSTICK_RADIUS / length;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / JOYSTICK_RADIUS, -dy / JOYSTICK_RADIUS);
  }

  function stop() {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  return (
    <div
      role="img"
      aria-label="Joystick: drag to walk"
      className="absolute bottom-32 left-4 z-20 flex h-32 w-32 touch-none items-center justify-center rounded-full border border-white/30 bg-ink/40 select-none sm:bottom-36"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <span
        className="h-14 w-14 rounded-full bg-white/85 shadow-lg"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

export default function Tour() {
  const { id } = useParams();
  const containerRef = useRef(null);
  const viewerRef = useRef(null);

  const [loaded, setLoaded] = useState({ loadedId: null, listing: null, error: "" });
  const listing = loaded.loadedId === id ? loaded.listing : null;
  const pageError = loaded.loadedId === id ? loaded.error : "";

  const [progress, setProgress] = useState(0);
  const [modelState, setModelState] = useState("loading"); // loading | ready | error
  const [measuring, setMeasuring] = useState(false);
  const [measurements, setMeasurements] = useState([]);
  const [waitingSecondPoint, setWaitingSecondPoint] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showHelp, setShowHelp] = useState(true);
  // Floors view: levels found in the model ([] or 1 level = no Floors button)
  const [levels, setLevels] = useState([]);
  const [floors, setFloors] = useState({ exploded: false, focusedLevel: null });
  const hasFloors = levels.length > 1;
  // Walk view: first person inside the model
  const [walk, setWalk] = useState({ walking: false, locked: false, guide: null });
  const [spawns, setSpawns] = useState([]); // quick-jump start points found in the model
  // Guided walk-through: how many stops the model's path has (0 = the model has none)
  const [routeStops, setRouteStops] = useState(0);
  const guide = walk.guide; // while it plays: { playing, room, arrived, number, count }
  // 360° walkthrough: null when the model has none, else { active, room, rooms, count, loading }
  const [pano, setPano] = useState(null);
  const inPano = Boolean(pano?.active);
  const touchScreen = window.matchMedia?.("(pointer: coarse)").matches ?? false;

  // Seller stats: count this tour open (the server ignores repeats within the hour and the owner)
  useEffect(() => {
    recordView(id, VIEW_KIND.TOUR);
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    getListing(id)
      .then((data) => !cancelled && setLoaded({ loadedId: id, listing: data, error: "" }))
      .catch(
        (err) =>
          !cancelled &&
          setLoaded({
            loadedId: id,
            listing: null,
            error: err.status === 404 ? "This property doesn't exist." : err.message,
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Start the 3D viewer once we know the tour file
  const tourUrl = listing?.tourUrl;
  useEffect(() => {
    // A photo walkthrough (tour.json) has its own screen below
    if (!tourUrl || isPhotoTour(tourUrl) || !containerRef.current) return undefined;
    const viewer = new TourViewer(containerRef.current, {
      onProgress: setProgress,
      onLoaded: () => setModelState("ready"),
      onError: () => setModelState("error"),
      onMeasure: (list, waiting) => {
        setMeasurements(list);
        setWaitingSecondPoint(waiting);
      },
      onLevels: setLevels,
      onFloorsChange: setFloors,
      onWalkChange: setWalk,
      onWalkSpawns: setSpawns,
      onWalkRoute: setRouteStops,
      onPanoTour: setPano,
    });
    // Some sample tours also come in a full-detail version, loaded on computers only
    viewer.load(tourFileUrl(tourUrl), sampleTourExtras(tourUrl).detailed ?? null);
    viewerRef.current = viewer;
    return () => {
      viewer.destroy();
      viewerRef.current = null;
    };
  }, [tourUrl]);

  // 360° walkthrough in / out: photo by photo through the home
  function togglePano() {
    const viewer = viewerRef.current;
    if (!viewer || !pano) return;
    if (inPano) {
      viewer.exitPanoTour();
      return;
    }
    setMeasuring(false);
    setAutoRotate(false);
    viewer.enterPanoTour();
  }

  function toggleMeasure() {
    const next = !measuring;
    setMeasuring(next);
    viewerRef.current?.setMeasuring(next);
    if (next) {
      setAutoRotate(false);
      viewerRef.current?.setAutoRotate(false);
    }
  }

  function toggleRotate() {
    const next = !autoRotate;
    setAutoRotate(next);
    viewerRef.current?.setAutoRotate(next);
  }

  // Floors apart / together. Measuring is switched off while apart, so distances stay true.
  function toggleFloors() {
    const viewer = viewerRef.current;
    if (!viewer || !hasFloors) return;
    if (!floors.exploded && measuring) {
      setMeasuring(false);
      viewer.setMeasuring(false);
    }
    viewer.setExploded(!floors.exploded);
  }

  // Walk in / out. Going in puts the floors together and stops measuring and rotating.
  function toggleWalk() {
    const viewer = viewerRef.current;
    if (!viewer) return;
    if (inPano) viewer.exitPanoTour({ fly: false });
    if (guide) {
      viewer.stopGuide(); // during the walk-through: walk on your own from here
      return;
    }
    if (walk.walking) {
      viewer.exitWalk();
      return;
    }
    setMeasuring(false);
    setAutoRotate(false);
    viewer.enterWalk();
  }

  // Guided walk-through on / off. It walks the visitor through the rooms along the model's path.
  function toggleGuide() {
    const viewer = viewerRef.current;
    if (!viewer || !routeStops) return;
    if (inPano) viewer.exitPanoTour({ fly: false });
    if (guide) {
      viewer.stopGuide();
      return;
    }
    setMeasuring(false);
    setAutoRotate(false);
    viewer.startGuide();
    // Space should pause the walk, not press the button that started it again
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  // Keyboard: P toggles walking, G the guided walk-through (Space or N: next room, B: back), V the 360°
  // walkthrough (arrows turn, Escape leaves it), F toggles the floors, Escape puts them back together
  useEffect(() => {
    if (modelState !== "ready") return undefined;
    const onKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
      if ((event.key === "v" || event.key === "V") && pano) {
        event.preventDefault();
        togglePano();
      } else if (inPano && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        viewerRef.current?.panoTourTurn(event.key === "ArrowLeft" ? 0.35 : -0.35);
      } else if (inPano && event.key === "Escape") {
        viewerRef.current?.exitPanoTour();
      } else if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        toggleWalk();
      } else if ((event.key === "g" || event.key === "G") && routeStops) {
        event.preventDefault();
        toggleGuide();
      } else if (
        guide &&
        (event.key === " " || event.key === "n" || event.key === "N") &&
        !event.target.closest?.("button, a")
      ) {
        event.preventDefault();
        viewerRef.current?.guideStep(1);
      } else if (guide && (event.key === "b" || event.key === "B")) {
        event.preventDefault();
        viewerRef.current?.guideStep(-1);
      } else if ((event.key === "f" || event.key === "F") && hasFloors && !walk.walking) {
        event.preventDefault();
        toggleFloors();
      } else if (event.key === "Escape" && floors.exploded) {
        viewerRef.current?.setExploded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  const backTo = buildRoute(ROUTES.LISTING, { id });

  // ----- no tour / not found -----
  usePageTitle(listing ? `3D tour · ${listing.title}` : "3D tour");

  if (pageError || (listing && !listing.tourUrl)) {
    return (
      <main className="grain flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center text-white">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-accent">
          <Icon name="cube" className="h-8 w-8" />
        </span>
        <h1 className="display mt-6 text-3xl">
          {pageError ? "Tour not available" : "The 3D tour is coming soon"}
        </h1>
        <p className="mt-3 max-w-md text-white/70">
          {pageError ||
            "Our team hasn't scanned this home yet. You can still see the photos and book a viewing."}
        </p>
        <Button to={pageError ? ROUTES.SEARCH : backTo} variant="gold" className="mt-8">
          <Icon name="arrowLeft" className="h-4 w-4" />
          {pageError ? "Explore homes" : "Back to the property"}
        </Button>
      </main>
    );
  }

  if (listing && isPhotoTour(listing.tourUrl)) {
    return <PhotoTourScreen listing={listing} url={tourFileUrl(listing.tourUrl)} backTo={backTo} />;
  }

  return (
    <main className="tour-ui fixed inset-0 overflow-hidden bg-[#0e1714] text-white">
      <div ref={containerRef} className="absolute inset-0" />

      {/* Loading / error overlay */}
      {(modelState !== "ready" || !listing) && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0e1714]">
          {modelState === "error" ? (
            <>
              <Icon name="alert" className="h-10 w-10 text-accent" />
              <p className="display mt-4 text-2xl">We couldn't open this tour</p>
              <p className="mt-2 max-w-sm text-center text-white/60">
                The 3D file is missing or damaged. Please try again later.
              </p>
              <Button to={backTo} variant="gold" className="mt-6">
                Back to the property
              </Button>
            </>
          ) : (
            <>
              <Logo markOnly tone="light" size={56} />
              <p className="mt-6 text-sm tracking-[0.25em] text-white/60 uppercase">
                Preparing tour
              </p>
              <div className="mt-4 h-1 w-56 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-300"
                  style={{ width: `${Math.max(progress, 6)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-white/40 tabular-nums">{progress}%</p>
            </>
          )}
        </div>
      )}

      {/* Top bar */}
      {listing && (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-5">
          <Link
            to={backTo}
            className="glass pointer-events-auto flex min-w-0 items-center gap-3 rounded-2xl py-2 pr-4 pl-2 transition hover:bg-white/15"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <Icon name="arrowLeft" className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold sm:max-w-md">
                {listing.title}
              </span>
              <span className="block text-xs text-white/60">
                {listing.district} · {formatPrice(listing.price, listing.type)}
              </span>
            </span>
          </Link>
          <div className="pointer-events-auto flex shrink-0 items-center gap-2">
            <span className="glass hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold md:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" /> Live 3D tour
            </span>
            {listing.status === LISTING_STATUS.LIVE && (
              <ShareButton
                variant="glass"
                url={shareLink(listing.id, { tour: true })}
                text={shareText(listing)}
                title={`${listing.title} · 3D tour`}
              />
            )}
          </div>
        </header>
      )}

      {/* Guided walk-through: the room, back / next (it only moves when asked), end */}
      {modelState === "ready" && guide && (
        <div
          role="status"
          className="glass absolute top-24 left-1/2 z-20 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 animate-fade-up items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {guide.moving ? `Walking to ${guide.room}` : guide.room || "Guided walk-through"}
            </span>
            <span className="block truncate text-[11px] text-white/60">
              {guide.room ? `${guide.number} of ${guide.count} · ` : ""}
              {touchScreen ? "Drag to look around" : "Drag to look around · WASD to walk yourself"}
            </span>
          </span>
          <button
            type="button"
            onClick={() => viewerRef.current?.guideStep(-1)}
            disabled={!guide.canBack}
            aria-label="Back to the room before"
            title="Back (B)"
            className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-white/10 px-3 text-xs font-semibold transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="chevronLeft" className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <button
            type="button"
            onClick={() => viewerRef.current?.guideStep(1)}
            disabled={!guide.canNext}
            aria-label="On to the next room"
            title="Next (Space or N)"
            className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-accent text-ink px-3 text-xs font-semibold transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <Icon name="chevronRight" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => viewerRef.current?.stopGuide()}
            aria-label="End the walk-through"
            title="End the walk-through (G)"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 360° walkthrough: the room, and how to move */}
      {modelState === "ready" && inPano && (
        <div
          role="status"
          className="glass absolute top-24 left-1/2 z-20 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 animate-fade-up items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {pano.room || "360° walkthrough"}
              {pano.loading && <span className="ml-2 text-white/60">Loading…</span>}
            </span>
            <span className="block truncate text-[11px] text-white/60">
              {touchScreen
                ? "Drag to look around · Tap a circle to move"
                : "Drag to look around · Click a circle to move · Scroll to zoom"}
            </span>
          </span>
          <button
            type="button"
            onClick={() => viewerRef.current?.exitPanoTour()}
            aria-label="Leave the 360° walkthrough"
            title="Leave the 360° walkthrough (Esc)"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      {modelState === "ready" && inPano && pano.map.spots.length > 2 && (
        <PanoMap
          map={pano.map}
          floor={pano.floor}
          current={pano.name}
          onGo={(name) => viewerRef.current?.panoTourGo(name)}
        />
      )}

      {/* Walking: how to move, and the joystick on touch screens */}
      {modelState === "ready" && walk.walking && !guide && (
        <p
          role="status"
          className={`glass absolute top-24 left-1/2 z-20 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 animate-fade-up rounded-full px-4 py-2 text-center text-xs font-semibold transition-opacity sm:text-sm ${
            walk.locked ? "opacity-60" : ""
          }`}
        >
          {touchScreen
            ? "Drag to look around · Joystick to walk"
            : "Click to look around · WASD to walk · Shift to run · Esc to stop"}
        </p>
      )}
      {modelState === "ready" && walk.walking && touchScreen && (
        <Joystick onMove={(x, y) => viewerRef.current?.walk?.setMoveInput(x, y)} />
      )}

      {/* Help card. Not on phones when the tour opens by flying inside: it would cover the house. */}
      {modelState === "ready" && showHelp && !walk.walking && !inPano && (
        <div
          className={`glass absolute top-24 left-3 z-20 max-w-xs animate-fade-up rounded-2xl p-4 text-sm sm:left-5 ${pano ? "hidden sm:block" : ""}`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-semibold">Look around</p>
            <button
              onClick={() => setShowHelp(false)}
              aria-label="Hide tips"
              className="text-white/60 hover:text-white"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>
          <ul className="mt-2 space-y-1.5 text-white/75">
            <li>Drag to rotate · Right-drag to move</li>
            <li>Scroll or pinch to zoom</li>
            <li>Use Measure, then click two points</li>
            {hasFloors && <li>Floors (or F) shows each storey on its own</li>}
            {pano && <li>360° (or V) tours the home photo by photo</li>}
            {routeStops > 0 && <li>Guided (or G) takes you room by room, at your pace</li>}
            <li>Walk (or P) to look around inside</li>
          </ul>
        </div>
      )}

      {/* Measurements panel */}
      {(measuring || measurements.length > 0) && modelState === "ready" && (
        <aside className="glass absolute top-24 right-3 z-20 w-64 animate-fade-up rounded-2xl p-4 sm:right-5">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Icon name="ruler" className="h-4 w-4 text-accent" /> Measurements
            </p>
            {measurements.length > 0 && (
              <button
                onClick={() => viewerRef.current?.clearMeasurements()}
                className="text-xs font-semibold text-white/60 hover:text-white"
              >
                Clear all
              </button>
            )}
          </div>
          {measuring && (
            <p className="mt-2 rounded-lg bg-accent/15 px-2.5 py-1.5 text-xs text-accent">
              {waitingSecondPoint
                ? "Now click the second point (Esc to cancel)"
                : "Click the first point on the model"}
            </p>
          )}
          <ul className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
            {measurements.map((m, i) => (
              <li
                key={m.id}
                className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-sm"
              >
                <span className="text-white/60">#{i + 1}</span>
                <span className="font-semibold tabular-nums">{formatLength(m.meters)}</span>
                <button
                  onClick={() => viewerRef.current?.removeMeasurement(m.id)}
                  aria-label="Remove measurement"
                  className="text-white/50 hover:text-white"
                >
                  <Icon name="x" className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
            {measurements.length === 0 && !measuring && (
              <li className="text-xs text-white/50">No measurements yet.</li>
            )}
          </ul>
        </aside>
      )}

      {/* Toolbar */}
      {modelState === "ready" && (
        <nav
          aria-label="Tour tools"
          className="glass absolute bottom-4 left-1/2 z-20 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 animate-fade-up flex-col items-center gap-1 rounded-2xl p-1.5 sm:bottom-6"
        >
          {/* Level chips, while the floors are apart */}
          {hasFloors && floors.exploded && (
            <div
              role="group"
              aria-label="Show one level"
              className="scroll-row flex max-w-full animate-fade-up gap-1 overflow-x-auto px-1 pt-0.5 pb-1"
            >
              {[
                { number: null, label: "All" },
                ...levels.map((l) => ({ ...l, label: l.isRoof ? "Roof" : `L${l.number}` })),
              ].map((level, i) => {
                const index = level.number === null ? null : i - 1;
                const on = floors.focusedLevel === index;
                return (
                  <button
                    key={level.label}
                    type="button"
                    aria-pressed={on}
                    aria-label={
                      level.number === null
                        ? "Show all levels"
                        : level.isRoof
                          ? "Show only the roof"
                          : `Show only level ${level.number}, ${level.name}`
                    }
                    onClick={() => viewerRef.current?.focusLevel(index)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      on ? "bg-accent text-ink" : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    {level.label}
                  </button>
                );
              })}
            </div>
          )}
          {/* Rooms of the 360° walkthrough */}
          {inPano && pano.rooms.length > 1 && (
            <div
              role="group"
              aria-label="Go to a room"
              className="scroll-row flex max-w-full animate-fade-up gap-1 overflow-x-auto px-1 pt-0.5 pb-1"
            >
              {pano.rooms.map(({ room }) => (
                <button
                  key={room}
                  type="button"
                  aria-pressed={pano.room === room}
                  onClick={() => viewerRef.current?.panoTourRoom(room)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    pano.room === room
                      ? "bg-accent text-ink"
                      : "bg-white/10 text-white/85 hover:bg-white/20"
                  }`}
                >
                  {room}
                </button>
              ))}
            </div>
          )}
          {/* Quick jumps while walking (only the start points this model has) */}
          {walk.walking && spawns.length > 0 && (
            <div
              role="group"
              aria-label="Jump to"
              className="scroll-row flex max-w-full animate-fade-up gap-1 overflow-x-auto px-1 pt-0.5 pb-1"
            >
              {spawns.map((spawn) => (
                <button
                  key={spawn.key}
                  type="button"
                  onClick={() => viewerRef.current?.walkTo(spawn.key)}
                  className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85 transition hover:bg-white/20"
                >
                  {spawn.label}
                </button>
              ))}
            </div>
          )}
          {/* Tight on phones: seven tools and Book fit in 360 px (scrolls on narrower screens) */}
          <div className="flex max-w-full items-center gap-0.5 overflow-x-auto sm:gap-1">
            <ToolButton
              icon="ruler"
              label="Measure"
              active={measuring}
              onClick={toggleMeasure}
              disabled={floors.exploded || walk.walking || inPano}
              hint={floors.exploded ? "Collapse floors to measure" : undefined}
              ariaLabel={floors.exploded ? "Measure (collapse floors to measure)" : "Measure"}
            />
            <ToolButton
              icon="rotate"
              label="Rotate"
              active={autoRotate}
              onClick={toggleRotate}
              disabled={walk.walking || inPano}
            />
            {hasFloors && (
              <ToolButton
                icon="floors"
                label="Floors"
                active={floors.exploded}
                onClick={toggleFloors}
                disabled={walk.walking || inPano}
                ariaLabel={
                  floors.exploded ? "Put the floors back together (F)" : "Separate the floors (F)"
                }
                hint="Separate the floors (F)"
              />
            )}
            {pano && (
              <ToolButton
                icon="pano"
                label="360°"
                active={inPano}
                onClick={togglePano}
                ariaLabel={inPano ? "Leave the 360° walkthrough (V)" : "360° walkthrough (V)"}
                hint="360° walkthrough, photo by photo (V)"
              />
            )}
            {routeStops > 0 && (
              <ToolButton
                icon="play"
                label="Guided"
                active={Boolean(guide)}
                onClick={toggleGuide}
                ariaLabel={guide ? "End the guided walk-through (G)" : "Guided walk-through (G)"}
                hint="Guided walk-through, room by room at your pace (G)"
              />
            )}
            <ToolButton
              icon="walk"
              label="Walk"
              active={walk.walking && !guide}
              onClick={toggleWalk}
              ariaLabel={
                guide
                  ? "Walk on your own from here (P)"
                  : walk.walking
                    ? "Stop walking (P)"
                    : "Walk around inside (P)"
              }
              hint="Walk around inside (P)"
            />
            <ToolButton
              icon="scan"
              label="Reset"
              ariaLabel={walk.walking || inPano ? "Leave and reset the view" : "Reset the view"}
              onClick={() => viewerRef.current?.resetView()}
            />
            <ToolButton
              icon="expand"
              label="Full"
              ariaLabel="Full screen"
              onClick={toggleFullscreen}
            />
            <span className="mx-0.5 h-8 w-px bg-white/15 sm:mx-1" />
            <Link
              to={buildRoute(ROUTES.BOOKING, { id })}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-accent px-3 py-3 text-sm font-semibold whitespace-nowrap text-ink transition hover:bg-white sm:px-4"
            >
              <Icon name="calendar" className="h-4 w-4" />
              <span className="hidden sm:inline">Book a visit</span>
            </Link>
          </div>
        </nav>
      )}
    </main>
  );
}
