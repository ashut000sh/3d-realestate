// Screen:    Tour
// URL:       ROUTES.TOUR  ("/listings/:id/tour")
// Owner:     M1  (see docs/TEAM.md)
// Wireframe: 6-7 3D Tour + Measure
// Job:       Full-screen 3D viewer of the LiDAR scan + measure tool.
//
// The 3D work is in TourViewer.js. This file loads the listing, keeps the state and handles the
// keys. What lies over the model is in the files imported below.
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { TOUR_TIME, VIEW_KIND } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getListing, updateListing } from "../../services/listings.service.js";
import { recordView } from "../../services/stats.service.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { sampleTourExtras } from "../../utils/sampleTours.js";
import { togetherLink } from "../../utils/shareLink.js";
import HouseDirection from "./HouseDirection.jsx";
import Joystick from "./Joystick.jsx";
import ListedLabel from "./ListedLabel.jsx";
import MeasurePanel from "./MeasurePanel.jsx";
import PanoMap from "./PanoMap.jsx";
import PhotoTourScreen from "./PhotoTourScreen.jsx";
import TimeOfDay from "./TimeOfDay.jsx";
import Together from "./Together.jsx";
import TourHeader from "./TourHeader.jsx";
import TourHelp from "./TourHelp.jsx";
import { TourLoading, TourProblem } from "./TourScreens.jsx";
import TourStatus from "./TourStatus.jsx";
import TourToolbar, { Tool, ToolGroup, TourChoices } from "./TourToolbar.jsx";
import { TourViewer } from "./TourViewer.js";
import { isPhotoTour } from "./photoTour.js";
import { timeFromParam } from "./timeOfDay.js";
import { useQuiet } from "./useQuiet.js";
import { useTogether } from "./useTogether.js";

// Uploaded tours live on the API server (/uploads/tours/...). Anything else that starts
// with "/" (like the seed data's /test-tour.glb) is a file in client/public on this site.
function tourFileUrl(tourUrl) {
  if (tourUrl.startsWith("/uploads/")) return mediaUrl(tourUrl);
  return tourUrl;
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
  const [covered, setCovered] = useState(true); // the loading picture is still over the model
  const [measuring, setMeasuring] = useState(false);
  const [measurements, setMeasurements] = useState([]);
  const [waitingSecondPoint, setWaitingSecondPoint] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  // Floors view: levels found in the model ([] or 1 level = no Floors button)
  const [levels, setLevels] = useState([]);
  const [floors, setFloors] = useState({ exploded: false, focusedLevel: null });
  // One floor of a building (docs/3D-PIPELINE.md): the level this listing is about, or undefined
  const listed = levels.find((level) => level.listed);
  const [listedView, setListedView] = useState("building"); // "building" | "floor"
  const hasFloors = levels.length > 1 && !listed;
  // Walk view: first person inside the model
  const [walk, setWalk] = useState({ walking: false, locked: false, guide: null });
  const [spawns, setSpawns] = useState([]); // quick-jump start points found in the model
  // Guided walk-through: how many stops the model's path has (0 = the model has none)
  const [routeStops, setRouteStops] = useState(0);
  const guide = walk.guide; // while it plays: { playing, room, arrived, number, count }
  // 360° walkthrough: null when the model has none, else { active, room, rooms, count, loading }
  const [pano, setPano] = useState(null);
  const inPano = Boolean(pano?.active);
  const timeWorks = !inPano || pano.times; // 360° pictures show other times only where there are some
  const inside = walk.walking || inPano; // measuring, turning and the floors need the outside view
  const quiet = useQuiet(inside);
  // Time of day: it is part of the address (?time=evening), so that it can be shared
  const [params, setParams] = useSearchParams();
  const time = timeFromParam(params.get("time"));
  const [showTime, setShowTime] = useState(time !== TOUR_TIME.DAY);
  const [light, setLight] = useState({ fixed: false, loading: null });
  // The seller's compass: null = closed, else { degrees, busy, error }
  const [turning, setTurning] = useState(null);
  const { user } = useAuth();
  const toast = useToast();
  const north = listing?.northOffsetDegrees ?? null;
  const touchScreen = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  // "Walk together": two people in this tour at the same time (?together=code is an invitation)
  const inviteCode = params.get("together");
  const [showHelp, setShowHelp] = useState(!inviteCode); // closes with the first drag (TourHelp.jsx)
  const [showTogether, setShowTogether] = useState(Boolean(inviteCode));
  const [following, setFollowing] = useState(false);
  const [pointing, setPointing] = useState(false);
  const together = useTogether({
    onPose: (pose) => viewerRef.current?.together.setPose(pose),
    onPoint: (place) => viewerRef.current?.together.showPoint(place),
    onTime: (next) => next !== time && showTimeOfDay(next),
  });
  const { sendPose, sendPoint } = together;
  const walkingTogether = together.status === "on" || together.status === "lost";
  const partner = together.people.find((person) => person.id !== together.you)?.name ?? null;

  // Count this tour open (the server counts each person once a day, and never the owner)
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
            error:
              err.status === 404
                ? "The listing may have been removed, or the link may be incorrect."
                : err.message,
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Start the 3D viewer once we know the tour file
  const tourUrl = listing?.tourUrl;
  const tourLitUrl = listing?.tourLitUrl;
  useEffect(() => {
    // A photo walkthrough (tour.json) has its own screen below
    if (!tourUrl || isPhotoTour(tourUrl) || !containerRef.current) return undefined;
    const extras = sampleTourExtras(tourUrl);
    const viewer = new TourViewer(containerRef.current, {
      onProgress: setProgress,
      onLoaded: () => {
        setModelState("ready");
        // Some homes open with their 360° pictures; the model is one press away (V)
        if (extras.start === "360") viewer.enterPanoTour();
      },
      onError: () => setModelState("error"),
      onMeasure: (list, waiting) => {
        setMeasurements(list);
        setWaitingSecondPoint(waiting);
      },
      onLevels: setLevels,
      onFloorsChange: setFloors,
      onListed: ({ view }) => setListedView(view),
      onWalkChange: setWalk,
      onWalkSpawns: setSpawns,
      onWalkRoute: setRouteStops,
      onPanoTour: setPano,
      onLight: setLight,
      onPose: sendPose,
      onFollow: setFollowing,
      onPoint: (place) => {
        setPointing(false);
        if (place) sendPoint(place);
      },
    });
    // Some sample tours also come in a full-detail version, loaded on computers only
    viewer.load({
      url: tourFileUrl(tourUrl),
      detailedUrl: extras.detailed,
      litUrl: tourLitUrl ? tourFileUrl(tourLitUrl) : extras.lit,
      litDetailedUrl: tourLitUrl ? null : extras.litDetailed,
    });
    viewerRef.current = viewer;
    return () => {
      viewer.destroy();
      viewerRef.current = null;
    };
  }, [tourUrl, tourLitUrl, sendPose, sendPoint]);

  // After the effect above, so that they reach a viewer that has just been made
  const degrees = turning?.degrees ?? north;
  useEffect(() => viewerRef.current?.setNorth(degrees), [degrees, tourUrl, tourLitUrl]);
  useEffect(() => viewerRef.current?.setTime(time), [time, tourUrl, tourLitUrl]);

  useEffect(() => {
    viewerRef.current?.together.setLive(walkingTogether);
  }, [walkingTogether, tourUrl, tourLitUrl]);
  useEffect(() => viewerRef.current?.together.setPartner(partner), [partner, tourUrl, tourLitUrl]);

  // Two people who walk together see the same time of day
  function changeTime(next) {
    showTimeOfDay(next);
    if (walkingTogether) together.sendTime(next);
  }

  function leaveTogether() {
    together.leave();
    setShowTogether(false);
    setPointing(false);
    setParams(
      (now) => {
        now.delete("together");
        return now;
      },
      { replace: true },
    );
  }

  function showTimeOfDay(next) {
    setParams(
      (now) => {
        if (next === TOUR_TIME.DAY) now.delete("time");
        else now.set("time", next);
        return now;
      },
      { replace: true },
    );
  }

  function openCompass() {
    setMeasuring(false);
    setAutoRotate(false);
    setShowHelp(false);
    viewerRef.current?.enterDirection();
    setTurning({ degrees: north ?? 0, busy: false, error: "" });
  }

  function closeCompass() {
    viewerRef.current?.exitDirection();
    setTurning(null);
  }

  async function saveDirection() {
    setTurning((now) => ({ ...now, busy: true, error: "" }));
    try {
      const { northOffsetDegrees } = await updateListing(id, {
        northOffsetDegrees: turning.degrees,
      });
      setLoaded((now) => ({ ...now, listing: { ...now.listing, northOffsetDegrees } }));
      closeCompass();
      toast("Direction saved.");
    } catch (err) {
      setTurning((now) => ({ ...now, busy: false, error: err.message }));
    }
  }

  // Everything back as it was at first: the view, the floors and the daylight
  function reset() {
    viewerRef.current?.resetView();
    if (listed) showListed("building"); // from the rooms too
    changeTime(TOUR_TIME.DAY);
  }

  // One floor of a building: the whole building from outside, or its rooms from above
  function showListed(view) {
    const viewer = viewerRef.current;
    if (!viewer || !listed) return;
    if (inPano) viewer.exitPanoTour();
    if (walk.walking) viewer.exitWalk();
    setShowHelp(false);
    setAutoRotate(false);
    viewer.showListed(view);
  }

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
      setShowHelp(false); // the measurements take its place
      setAutoRotate(false);
      viewerRef.current?.setAutoRotate(false);
    }
  }

  function toggleRotate() {
    setShowHelp(false);
    const next = !autoRotate;
    setAutoRotate(next);
    viewerRef.current?.setAutoRotate(next);
  }

  // Floors apart / together. Measuring is switched off while apart, so distances stay true.
  function toggleFloors() {
    const viewer = viewerRef.current;
    if (!viewer || !hasFloors) return;
    setShowHelp(false);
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
    if (inPano) viewer.exitPanoTour();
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
    if (inPano) viewer.exitPanoTour();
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
  // walkthrough (arrows turn, Escape leaves it), F toggles the floors, Escape puts them back together,
  // T opens the times of day
  useEffect(() => {
    if (modelState !== "ready" || turning) return undefined;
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
      } else if ((event.key === "f" || event.key === "F") && listed) {
        event.preventDefault();
        showListed(listedView === "building" ? "floor" : "building");
      } else if ((event.key === "f" || event.key === "F") && hasFloors && !walk.walking) {
        event.preventDefault();
        toggleFloors();
      } else if ((event.key === "t" || event.key === "T") && timeWorks) {
        event.preventDefault();
        setShowTime((now) => !now);
      } else if (event.key === "Escape" && floors.exploded) {
        viewerRef.current?.setExploded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const check = () => setFullScreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", check);
    return () => document.removeEventListener("fullscreenchange", check);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  const backTo = buildRoute(ROUTES.LISTING, { id });

  usePageTitle(listing ? `3D tour of ${listing.title}` : "3D tour");

  // ----- no tour / not found -----
  if (pageError) {
    return (
      <TourProblem
        title="This tour is not available"
        text={pageError}
        action={<Button to={ROUTES.SEARCH}>Explore homes</Button>}
      />
    );
  }
  if (listing && !listing.tourUrl) {
    return (
      <TourProblem
        icon="cube"
        title="A 3D tour of this home is not available yet"
        text="You can still view the photos and book a viewing."
        action={<Button to={backTo}>Back to the listing</Button>}
      />
    );
  }
  if (modelState === "error") {
    return (
      <TourProblem
        title="This tour could not be opened"
        text="The 3D file is missing or damaged. Please try again later."
        action={<Button to={backTo}>Back to the listing</Button>}
      />
    );
  }

  if (listing && isPhotoTour(listing.tourUrl)) {
    return <PhotoTourScreen listing={listing} url={tourFileUrl(listing.tourUrl)} backTo={backTo} />;
  }

  const ready = modelState === "ready" && Boolean(listing);

  const keys = [
    ["P", "Walk around inside"],
    routeStops > 0 && ["G", "Guided walk-through"],
    pano && ["V", "360° pictures"],
    hasFloors && ["F", "Separate the floors"],
    listed && ["F", "Whole building or this office"],
    ["T", "Time of day"],
  ].filter(Boolean);
  // The browser of an iPhone can't do this
  const canFullScreen = document.fullscreenEnabled;
  // Together, Measure, Rotate, Reset, Full screen and the ones above. Across a phone fit eight, so the least
  // needed ones are left out there: first Help, then Rotate, then Full screen. A
  // building has "Building" instead of Reset there.
  const tools = 4 + keys.length + (canFullScreen ? 1 : 0) + (listed ? 1 : 0);

  return (
    // tour-dark: dark glass over the model, the same as on the photo tours (index.css)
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
          progress={progress}
          done={ready}
          onGone={() => {
            setCovered(false);
            viewerRef.current?.pulseListed();
          }}
        />
      )}

      {listed && (
        <ListedLabel
          title={listed.summary || "This floor"}
          text={[
            `${listed.name} of ${levels.filter((level) => !level.isRoof).length}`,
            listing.areaSqft && `${listing.areaSqft.toLocaleString("en-IN")} sq ft`,
          ]
            .filter(Boolean)
            .join(" · ")}
          viewer={viewerRef}
          shown={ready && !covered && !turning && !inside && listedView === "building"}
          onOpen={() => showListed("floor")}
        />
      )}

      {ready && !turning && <TourHeader listing={listing} backTo={backTo} time={time} />}

      {ready && turning && (
        <HouseDirection
          degrees={turning.degrees}
          facing={listing.facing}
          busy={turning.busy}
          error={turning.error}
          onTurn={(degrees) => setTurning((now) => ({ ...now, degrees }))}
          onSize={(width) => viewerRef.current?.fitDirection(width)}
          onSave={saveDirection}
          onCancel={closeCompass}
        />
      )}

      {/* Guided walk-through: the room, back / next (it only moves when asked), end */}
      {ready && guide && (
        <TourStatus
          title={guide.moving ? `Next stop: ${guide.room}` : guide.room || "Guided walk-through"}
          hint={guide.room ? `Stop ${guide.number} of ${guide.count}` : "Drag to look around"}
          stay
        >
          <Button
            variant="secondary"
            size="sm"
            onClick={() => viewerRef.current?.guideStep(-1)}
            disabled={!guide.canBack}
            aria-label="Previous room"
            title="Back (B)"
          >
            <Icon name="chevronLeft" />
            <span className="max-sm:hidden">Back</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => viewerRef.current?.guideStep(1)}
            disabled={!guide.canNext}
            aria-label="Next room"
            title="Next (Space or N)"
          >
            Next
            <Icon name="chevronRight" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => viewerRef.current?.stopGuide()}
            aria-label="End the walk-through"
            title="End the walk-through (G)"
          >
            <Icon name="x" />
          </Button>
        </TourStatus>
      )}

      {/* 360° pictures: the room, and how to move */}
      {ready && inPano && (
        <TourStatus
          title={
            pano.loading ? `Loading ${pano.room || "the picture"}…` : pano.room || "360° pictures"
          }
          hint={
            touchScreen
              ? "Drag to look around, tap a circle to move"
              : "Drag to look around, click a circle to move, scroll to zoom"
          }
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => viewerRef.current?.exitPanoTour()}
            aria-label="Leave the 360° pictures"
            title="Leave the 360° pictures (Esc)"
          >
            <Icon name="x" />
          </Button>
        </TourStatus>
      )}
      {ready && inPano && pano.map.spots.length > 2 && (
        <PanoMap
          map={pano.map}
          floor={pano.floor}
          current={pano.name}
          label={listed?.name}
          onGo={(name) => viewerRef.current?.panoTourGo(name)}
        />
      )}

      {/* Walking: how to move, and the joystick on touch screens */}
      {ready && walk.walking && !guide && (
        <TourStatus
          title="Walking inside"
          hint={
            touchScreen
              ? "Drag to look around, use the joystick to walk"
              : `${walk.locked ? "" : "Click to look around, "}W A S D to walk, Shift to run, Esc to stop`
          }
        />
      )}
      {ready && walk.walking && touchScreen && (
        <Joystick onMove={(x, y) => viewerRef.current?.walk?.setMoveInput(x, y)} />
      )}

      {ready && !turning && (showTogether || walkingTogether) && (
        <Together
          together={together}
          inviteCode={inviteCode}
          link={togetherLink(id, together.code)}
          title={listing.title}
          name={user?.name?.split(" ")[0] ?? ""}
          following={following}
          pointing={pointing}
          low={inside}
          onStart={(name) => together.start(Number(id), name, time)}
          onJoin={(name) => together.join(inviteCode, name)}
          onLeave={leaveTogether}
          onFollow={(on) => viewerRef.current?.together.setFollowing(on)}
          onPoint={(on) => {
            setPointing(on);
            viewerRef.current?.together.setPointing(on);
          }}
          onClose={() => setShowTogether(false)}
        />
      )}

      {ready && showHelp && !inside && !showTogether && (
        <TourHelp touch={touchScreen} keys={keys} onClose={() => setShowHelp(false)} />
      )}

      {ready && (measuring || measurements.length > 0) && !inside && (
        <MeasurePanel
          measuring={measuring}
          waitingSecondPoint={waitingSecondPoint}
          measurements={measurements}
          onRemove={(measureId) => viewerRef.current?.removeMeasurement(measureId)}
          onClear={() => viewerRef.current?.clearMeasurements()}
        />
      )}

      {ready && !turning && (
        <TourToolbar
          choices={
            <>
              {showTime && timeWorks && (
                <TimeOfDay
                  time={time}
                  onTime={changeTime}
                  light={light}
                  directionSet={north !== null}
                  pictures={inPano}
                  onTurn={user?.id === listing.seller.id ? openCompass : undefined}
                />
              )}
              {hasFloors && floors.exploded && (
                <TourChoices
                  label="Show one level"
                  items={[
                    {
                      key: "all",
                      label: "All levels",
                      active: floors.focusedLevel === null,
                      onClick: () => viewerRef.current?.focusLevel(null),
                    },
                    ...levels.map((level, index) => ({
                      key: index,
                      label: level.isRoof ? "Roof" : `Level ${level.number}`,
                      name: level.isRoof ? "Roof" : `Level ${level.number}, ${level.name}`,
                      active: floors.focusedLevel === index,
                      onClick: () => viewerRef.current?.focusLevel(index),
                    })),
                  ]}
                />
              )}
              {inPano && pano.rooms.length > 1 && (
                <TourChoices
                  label="Go to a room"
                  items={pano.rooms.map(({ room }) => ({
                    key: room,
                    label: room,
                    active: pano.room === room,
                    onClick: () => viewerRef.current?.panoTourRoom(room),
                  }))}
                />
              )}
              {/* Only the start points this model has; a home on one floor needs no choice */}
              {walk.walking && spawns.length > 1 && (
                <TourChoices
                  label="Jump to"
                  items={spawns.map((spawn) => ({
                    key: spawn.key,
                    label: spawn.label,
                    onClick: () => viewerRef.current?.walkTo(spawn.key),
                  }))}
                />
              )}
            </>
          }
        >
          <ToolGroup label="View options">
            <Tool
              icon="walk"
              label="Walk"
              active={walk.walking && !guide}
              onClick={toggleWalk}
              shortcut="P"
              title="Walk around inside (P)"
              name={
                guide
                  ? "Walk on your own from here"
                  : walk.walking
                    ? "Stop walking"
                    : "Walk around inside"
              }
            />
            {routeStops > 0 && (
              <Tool
                icon="play"
                label="Guided"
                active={Boolean(guide)}
                onClick={toggleGuide}
                shortcut="G"
                title="Guided walk-through, room by room at your pace (G)"
                name={guide ? "End the guided walk-through" : "Guided walk-through"}
              />
            )}
            {pano && (
              <Tool
                icon="pano"
                label="360°"
                active={inPano}
                onClick={togglePano}
                shortcut="V"
                title="360° pictures, room by room (V)"
                name={inPano ? "Leave the 360° pictures" : "360° pictures"}
              />
            )}
            {listed && (
              <>
                <Tool
                  icon="building"
                  label="Building"
                  before="Whole building"
                  active={!inside && listedView === "building"}
                  onClick={() => showListed("building")}
                  shortcut="F"
                  title="The whole building from outside (F)"
                  name="Whole building"
                />
                <Tool
                  icon="floors"
                  label="Office"
                  before={listed.summary || "This floor"}
                  active={!inside && listedView === "floor"}
                  onClick={() => showListed("floor")}
                  shortcut="F"
                  title="The rooms of this floor from above (F)"
                  name={listed.summary || "This floor"}
                />
              </>
            )}
            {hasFloors && !inside && (
              <Tool
                icon="floors"
                label="Floors"
                active={floors.exploded}
                onClick={toggleFloors}
                shortcut="F"
                title="Separate the floors (F)"
                name={floors.exploded ? "Put the floors back together" : "Separate the floors"}
              />
            )}
            {timeWorks && (
              <Tool
                icon="sun"
                label="Time"
                more=" of day"
                active={showTime}
                onClick={() => setShowTime((now) => !now)}
                shortcut="T"
                title="Morning, day, evening or night (T)"
                name="Time of day"
              />
            )}
            <Tool
              icon="users"
              label="Invite"
              before="Together"
              active={showTogether || walkingTogether}
              onClick={() => {
                if (walkingTogether) return; // it ends with "End" in the panel
                setShowHelp(false);
                setShowTogether((now) => !now);
              }}
              title="Walk through with somebody else"
              name="Walk through together"
            />
          </ToolGroup>
          <ToolGroup label="Tools">
            {/* From the outside only */}
            {!inside && (
              <>
                <Tool
                  small
                  icon="ruler"
                  label="Measure"
                  active={measuring}
                  onClick={toggleMeasure}
                  disabled={floors.exploded}
                  title={
                    floors.exploded ? "Put the floors together to measure" : "Measure a distance"
                  }
                  name={floors.exploded ? "Measure (put the floors together first)" : "Measure"}
                />
                <Tool
                  small
                  icon="rotate"
                  label="Rotate"
                  active={autoRotate}
                  onClick={toggleRotate}
                  title="Rotate the model slowly"
                  className={tools > 8 ? "max-sm:hidden" : ""}
                />
              </>
            )}
            <Tool
              small
              icon="scan"
              label="Reset"
              onClick={reset}
              title="Back to the first view, by day"
              className={listed ? "max-sm:hidden" : ""}
              name={inside ? "Leave and reset the view" : "Reset the view"}
            />
            {canFullScreen && (
              <Tool
                small
                icon="expand"
                label="Full"
                more=" screen"
                active={fullScreen}
                onClick={toggleFullscreen}
                className={tools > 9 ? "max-sm:hidden" : ""}
                name="Full screen"
              />
            )}
            {!inside && (
              <Tool
                small
                icon="info"
                label="Help"
                active={showHelp}
                onClick={() => setShowHelp((now) => !now)}
                title="How to navigate"
                className={tools > 7 ? "max-sm:hidden" : ""}
              />
            )}
          </ToolGroup>
        </TourToolbar>
      )}
    </main>
  );
}
