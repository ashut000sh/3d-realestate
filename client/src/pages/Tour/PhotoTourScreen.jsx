// The Tour screen for a photo walkthrough (photoTour.js): the photo fills the screen, with the
// room you are in, Back / Next through the tour, a strip of every stop, the info card and, when the
// tour has a floor plan, a small map of where each photo was taken (PhotoMap). A tour with a 3D
// model also gets Inside / Dollhouse / Floor plan views, like a scanned tour.
import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button.jsx";
import Dialog from "../../components/Dialog.jsx";
import Icon from "../../components/Icon.jsx";
import Segmented from "../../components/Segmented.jsx";
import PhotoMap from "./PhotoMap.jsx";
import TourHeader from "./TourHeader.jsx";
import { TourLoading, TourProblem } from "./TourScreens.jsx";
import TourStatus from "./TourStatus.jsx";
import { PhotoTour } from "./photoTour.js";
import { useQuiet } from "./useQuiet.js";

const VIEWS = [
  { value: "inside", label: "Inside" },
  { value: "dollhouse", label: "Dollhouse" },
  { value: "plan", label: "Floor plan" },
];
const PLACE_NAME = { dollhouse: "Dollhouse", plan: "Floor plan" };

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
  const [covered, setCovered] = useState(true); // the loading picture is still over the tour
  const inside = mode === "inside";
  const ready = state === "ready";
  const quiet = useQuiet(ready && inside && !info);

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

  // How to move is shown first, then where you are
  useEffect(() => {
    if (state !== "ready") return undefined;
    const timer = setTimeout(() => setShowHelp(false), 7000);
    return () => clearTimeout(timer);
  }, [state]);

  // Keyboard: arrows / Space walk through the tour, Escape closes the card
  useEffect(() => {
    function onKey(event) {
      if (event.target.closest?.("input, textarea, [role=dialog]")) return;
      const onButton = event.target.closest?.("button, a"); // Space presses it
      if (event.key === "Escape") setInfo(null);
      else if (event.key === "ArrowRight" || (event.key === " " && !onButton)) {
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

  if (state === "error") {
    return (
      <TourProblem
        title="This tour could not be opened"
        text="The photos of this tour are missing. Please try again later."
        action={<Button to={backTo}>Back to the listing</Button>}
      />
    );
  }

  const base = url.slice(0, url.lastIndexOf("/") + 1);

  return (
    // tour-dark: the same panels as on the 3D tour, in dark (index.css)
    <main
      className="tour-dark fixed inset-0 overflow-hidden bg-background text-text"
      data-quiet={quiet || undefined}
    >
      <div
        ref={containerRef}
        className="absolute inset-0"
        onPointerDown={() => setShowHelp(false)}
      />

      {covered && (
        <TourLoading
          listing={listing}
          backTo={backTo}
          done={ready}
          onGone={() => setCovered(false)}
        />
      )}

      {ready && <TourHeader listing={listing} backTo={backTo} />}

      {/* Where you are */}
      {ready && here && (
        <TourStatus
          title={
            here.moving
              ? `Next stop: ${here.name}`
              : inside
                ? `${here.room}: ${here.name}`
                : PLACE_NAME[mode]
          }
          hint={
            showHelp
              ? "Drag to look around, choose a circle to walk there"
              : inside
                ? `Stop ${here.index + 1} of ${here.count}`
                : "Choose a circle to go in"
          }
        />
      )}

      {/* Floor plan with where you are */}
      {ready && tour?.map && inside && (
        <PhotoMap tour={tour} base={base} current={here?.id} onGo={go} />
      )}

      {/* Bottom: the view, and every stop between Back and Next */}
      {tour && (
        <nav
          aria-label="Stops of the walkthrough"
          className="tour-ui tour-panel absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 pt-2 pr-edge-2 pb-edge-2 pl-edge-2 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 sm:inset-x-4 sm:bottom-edge-4 sm:p-3 md:flex-row md:items-end md:gap-4"
        >
          {tour.model && (
            <Segmented label="View" value={mode} onChange={changeMode} options={VIEWS} />
          )}
          <div className="flex min-w-0 flex-1 items-end gap-2 sm:gap-4">
            <Button
              variant="secondary"
              onClick={() => step(-1)}
              aria-label="Previous stop"
              className="max-sm:w-11 max-sm:px-0"
            >
              <Icon name="chevronLeft" />
              <span className="max-sm:hidden">Back</span>
            </Button>
            <ol ref={stripRef} className="scroll-row flex min-w-0 flex-1 gap-2 overflow-x-auto">
              {tour.views.map((view, index) => {
                const current = here?.id === view.id;
                const firstOfRoom = index === 0 || tour.views[index - 1].room !== view.room;
                return (
                  <li
                    key={view.id}
                    className={`shrink-0 ${firstOfRoom && index > 0 ? "ml-2" : ""}`}
                  >
                    {/* The room's name over its first photo */}
                    <span
                      aria-hidden="true"
                      className="block h-5 w-0 text-xs font-medium whitespace-nowrap"
                    >
                      {firstOfRoom ? view.room : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => go(view.id)}
                      aria-current={current ? "location" : undefined}
                      aria-label={`${view.room}: ${view.name}`}
                      title={view.name}
                      className={`block h-15 w-24 overflow-hidden rounded-photo border-2 transition-opacity -outline-offset-2 ${
                        current ? "border-brass" : "border-transparent opacity-70 hover:opacity-100"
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
            <Button
              variant="secondary"
              onClick={() => step(1)}
              aria-label="Next stop"
              className="max-sm:w-11 max-sm:px-0"
            >
              <span className="max-sm:hidden">Next</span>
              <Icon name="chevronRight" />
            </Button>
          </div>
        </nav>
      )}

      {/* About a detail (the "i" points) */}
      {info && (
        <Dialog title={info.title} onClose={() => setInfo(null)}>
          {info.image && (
            <img
              src={info.image}
              alt={info.title}
              className="mb-4 aspect-video w-full rounded-card object-cover"
            />
          )}
          <p>{info.text}</p>
        </Dialog>
      )}
    </main>
  );
}
