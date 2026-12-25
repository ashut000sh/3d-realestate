// "Look around": the living room of the shown house as a live 360° view. The day passes while the
// visitor scrolls, from the first sun to the lamps at night. Whoever takes the sun, keeps it: from
// then on scrolling does not move it any more. The view itself: utils/roomPano.js.
import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { DAYTIMES } from "../../utils/daytime.js";
import SunPath from "../../components/SunPath.jsx";
import { RoomPano, canShowPano } from "../../utils/roomPano.js";

const WORDS = [
  { title: "The first sun crosses the floor", text: "See which rooms are bright in the morning." },
  { title: "Daylight from the garden", text: "Stand at the window and look at the view." },
  { title: "The lamps go on", text: "The same room, an hour before dinner." },
  { title: "Quiet after dark", text: "Find out how the room feels at night." },
];
const START = { yaw: 0.68, pitch: 0.02 };
const TURN = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] };
const picture = (i) => `/home/look-${i}.webp`;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// home: the listing the room belongs to, once it is loaded
export default function LookInside({ home }) {
  const section = useRef(null);
  const canvas = useRef(null);
  const view = useRef(null);
  const hand = useRef(null); // where the finger was
  const [time, setTime] = useState(0);
  const [ownSun, setOwnSun] = useState(false);
  const [touched, setTouched] = useState(false);
  const [ready, setReady] = useState(false);
  const [flat] = useState(() => !canShowPano());
  const [still] = useState(calm); // less motion: the sun waits for the visitor

  // The view starts shortly before it comes into sight, and rests while it is out of sight
  useEffect(() => {
    if (flat) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !view.current) {
          const pano = new RoomPano(canvas.current, {
            url: picture,
            count: DAYTIMES.length,
            drift: !calm(),
            ...START,
          });
          view.current = pano;
          pano.show(true);
          pano.start(0).then(
            () => setReady(true),
            () => {},
          );
        }
        view.current?.show(entry.isIntersecting);
      },
      { rootMargin: "60% 0px" },
    );
    observer.observe(section.current);
    return () => {
      observer.disconnect();
      view.current?.destroy();
      view.current = null;
    };
  }, [flat]);

  useEffect(() => {
    view.current?.setTime(time);
  }, [time, ready]);

  // Scrolling moves the sun, until the visitor does
  useEffect(() => {
    if (ownSun || still) return undefined;
    let frame = 0;
    const follow = () => {
      frame = 0;
      const { top, height } = section.current.getBoundingClientRect();
      const way = height - window.innerHeight;
      if (way <= 0) return;
      // Still at both ends, so that morning and night can be seen for a moment
      const passed = Math.min(1, Math.max(0, (-top / way - 0.08) / 0.8));
      setTime(Math.round(passed * (DAYTIMES.length - 1) * 100) / 100);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(follow);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    follow();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ownSun, still]);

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

  const now = Math.round(time);

  return (
    <section
      ref={section}
      aria-labelledby="look-title"
      className={`relative mt-section overflow-clip rounded-[2.5rem] ${still ? "" : "h-[300svh]"}`}
    >
      <div className="look-frame sticky top-0 isolate h-svh min-h-[36rem] overflow-clip bg-void text-white">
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
          style={{ opacity: 1 - 0.2 * Math.max(0, time - 1) }}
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
              Look around in the living room, from morning to night
            </h2>
            {/* All four lines lie on one another, so that nothing jumps when they change */}
            <div className="grid" aria-live="off">
              {WORDS.map((words, i) => (
                <div
                  key={words.title}
                  aria-hidden={i !== now}
                  className={`col-start-1 row-start-1 self-end transition duration-500 ${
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
                value={time}
                onChange={(value) => {
                  setOwnSun(true);
                  setTime(value);
                }}
              />
            </div>
            {home && (
              <Button
                to={buildRoute(ROUTES.TOUR, { id: home.id })}
                variant="sun"
                size="lg"
                className="mt-3 w-full"
              >
                Walk through the whole house <Icon name="arrowRight" className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
