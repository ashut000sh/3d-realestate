// "Look around": the living room of the shown house as a live 360° view. The day passes by itself while
// the room is in sight, from the first sun to the lamps at night and on to the next morning
// (utils/dayClock.js). Whoever takes the sun, keeps it: the day stands still until the play button is
// pressed. The view itself: utils/roomPano.js.
import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { DAY_SECONDS, secondsAt, timeAt } from "../../utils/dayClock.js";
import { DAYTIMES } from "../../utils/daytime.js";
import SunPath from "../../components/SunPath.jsx";
import { RoomPano, canShowPano } from "../../utils/roomPano.js";

const WORDS = [
  { title: "Morning light", text: "See which rooms are bright in the morning." },
  { title: "Daylight from the garden", text: "See the view from the window." },
  { title: "Evening light", text: "The same room as the lamps come on." },
  { title: "After dark", text: "See how the room feels at night." },
];
const NIGHT = DAYTIMES.length - 1;
const START = { yaw: 0.68, pitch: 0.02 };
const TURN = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] };
const picture = (i) => `/home/look-${i}.webp`;
const SHARP = 8192; // dots around the room on the screen of a computer, sharp enough for 4K; the others have 4096
const sharpPicture = (i) => `/home/look-${i}-${SHARP}.webp`;
const canBeSharp = () => window.matchMedia("(min-width: 64rem)").matches && canShowPano(SHARP);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// home: the listing the room belongs to, once it is loaded
export default function LookInside({ home }) {
  const section = useRef(null);
  const canvas = useRef(null);
  const view = useRef(null);
  const hand = useRef(null); // where the finger was
  const [time, setTime] = useState(0); // 0 morning to 3 night, 3 to 4 on to the next morning
  const [touched, setTouched] = useState(false);
  const [ready, setReady] = useState(false);
  const [flat] = useState(() => !canShowPano());
  const [running, setRunning] = useState(() => !calm()); // less motion: the sun waits for the visitor

  // The view starts shortly before it comes into sight, and turns only when a visitor is there
  useEffect(() => {
    if (flat) return undefined;
    let inSight = false; // the browser may tell this before the view is there
    const observer = new IntersectionObserver(
      (news) => {
        const entry = news.at(-1); // after a quick scroll there are several, only the last one is true
        if (entry.isIntersecting && !view.current) {
          const large = canBeSharp();
          const pano = new RoomPano(canvas.current, {
            url: large ? sharpPicture : picture,
            large,
            count: DAYTIMES.length,
            drift: !calm(),
            round: true,
            ...START,
          });
          view.current = pano;
          pano.show(inSight);
          pano.start(0).then(
            () => setReady(true),
            () => {},
          );
        }
      },
      { rootMargin: "60% 0px" },
    );
    const turning = new IntersectionObserver(
      (news) => {
        inSight = news.at(-1).intersectionRatio > 0.1;
        view.current?.show(inSight);
      },
      { threshold: [0, 0.1, 0.2] },
    );
    observer.observe(section.current);
    turning.observe(section.current);
    return () => {
      observer.disconnect();
      turning.disconnect();
      view.current?.destroy();
      view.current = null;
    };
  }, [flat]);

  useEffect(() => {
    view.current?.setTime(time);
  }, [time, ready]);

  // The day passes while most of the room is in sight. It waits for a picture that is still on its way
  const timeNow = useRef(0);
  useEffect(() => {
    timeNow.current = time;
  }, [time]);
  useEffect(() => {
    if (!running || !(ready || flat)) return undefined;
    let frame = 0;
    let before = 0;
    let seconds = secondsAt(timeNow.current);
    const tick = (stamp) => {
      const step = before ? Math.min(0.1, (stamp - before) / 1000) : 0;
      before = stamp;
      const next = timeAt((seconds + step) % DAY_SECONDS);
      if (flat || next % 1 === 0 || view.current?.has(Math.ceil(next) % DAYTIMES.length)) {
        seconds = (seconds + step) % DAY_SECONDS;
        setTime(Math.round(next * 200) / 200);
      }
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(
      (news) => {
        const entry = news.at(-1); // after a quick scroll there are several, only the last one is true
        cancelAnimationFrame(frame);
        before = 0;
        if (entry.isIntersecting) frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(section.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [running, ready, flat]);

  function take(event) {
    if (event.button > 0) return;
    hand.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    view.current?.hold(true);
  }
  function pull(event) {
    if (!hand.current) return;
    const { x, y } = hand.current;
    hand.current = { x: event.clientX, y: event.clientY };
    view.current?.turn(event.clientX - x, event.clientY - y);
    setTouched(true);
  }
  function release() {
    if (!hand.current) return;
    hand.current = null;
    view.current?.hold(false);
  }
  function onKey(event) {
    const turn = TURN[event.key];
    if (!turn) return;
    event.preventDefault();
    view.current?.turn(...turn);
    setTouched(true);
  }

  // From night to the next morning the sun goes out at one end and comes up at the other
  const dawn = Math.max(0, time - NIGHT); // 0 to 1
  const sun = dawn >= 0.5 ? 0 : Math.min(NIGHT, time);
  const sunShown = Math.abs(1 - 2 * dawn);
  const now = Math.round(sun);
  const dark = dawn > 0 ? (NIGHT - 1) * (1 - dawn) : Math.max(0, time - 1);

  return (
    <section
      ref={section}
      aria-labelledby="look-title"
      className="relative mt-section overflow-clip rounded-[2.5rem]"
    >
      <div className="look-frame relative isolate h-[calc(100svh-var(--spacing-header)-1rem)] min-h-[34rem] overflow-clip bg-void text-white">
        {flat ? (
          <img
            src={picture(now)}
            alt="Living room with two sofas below high windows"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
        ) : (
          <div
            role="application"
            tabIndex={0}
            aria-label="Living room as a 360° view. Turn it with the arrow keys."
            onPointerDown={take}
            onPointerMove={pull}
            onPointerUp={release}
            onPointerCancel={release}
            onKeyDown={onKey}
            className="absolute inset-0 -z-10 cursor-grab touch-pan-y outline-none focus-visible:outline-3 focus-visible:-outline-offset-8 focus-visible:outline-sun active:cursor-grabbing"
          >
            <canvas
              ref={canvas}
              className={`h-full w-full transition-opacity duration-1000 ${ready ? "" : "opacity-0"}`}
            />
          </div>
        )}
        {/* After dark the room itself is dark enough */}
        <div
          aria-hidden="true"
          className="look-shade pointer-events-none absolute inset-0 -z-10"
          style={{ opacity: 1 - 0.2 * dark }}
        />

        {!flat && (
          <p
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-1/2 inline-flex -translate-1/2 items-center gap-3 rounded-full whitespace-nowrap bg-void/60 py-3 pr-6 pl-5 font-medium ring-1 ring-white/20 backdrop-blur-md transition-opacity duration-500 ${
              touched || !ready ? "opacity-0" : ""
            }`}
          >
            <Icon name="pano" className="h-5 w-5 text-sun" /> Drag to look around
          </p>
        )}

        <div className="pointer-events-none mx-auto flex h-full max-w-[110rem] flex-col justify-end gap-8 p-4 pb-edge-4 sm:p-8 lg:flex-row lg:items-end lg:justify-between lg:p-12">
          <div className="max-w-2xl">
            <h2 id="look-title" className="sr-only">
              See the living room from morning to night
            </h2>
            {/* All four lines lie on one another, so that nothing jumps when they change */}
            <div className="grid" aria-live="off">
              {WORDS.map((words, i) => (
                <div
                  key={words.title}
                  aria-hidden={i !== now}
                  className={`col-start-1 row-start-1 self-end transition duration-300 ${
                    i === now
                      ? ""
                      : i < now
                        ? "-translate-y-6 opacity-0"
                        : "translate-y-6 opacity-0"
                  }`}
                >
                  <p className="poster-2">{words.title}</p>
                  <p className="mt-4 text-lg text-white/85 lg:text-xl">{words.text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="pointer-events-auto w-full shrink-0 lg:w-[23rem]">
            <div className="glass p-5 pb-4">
              <SunPath
                value={sun}
                shown={sunShown}
                onChange={(value) => {
                  setRunning(false);
                  setTime(value);
                }}
              />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setRunning(!running)}
                aria-label={running ? "Pause the day" : "Play the day"}
                title={running ? "Pause the day" : "Play the day"}
                className="glass flex h-14 w-14 shrink-0 items-center justify-center rounded-full! transition-colors hover:bg-white/15"
              >
                <Icon name={running ? "pause" : "play"} className="h-5 w-5" />
              </button>
              {home && (
                <Button
                  to={buildRoute(ROUTES.TOUR, { id: home.id })}
                  variant="sun"
                  size="lg"
                  className="min-w-0 flex-1"
                >
                  Walk through the whole house <Icon name="arrowRight" className="h-5 w-5" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
