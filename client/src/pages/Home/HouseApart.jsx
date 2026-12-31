// "Explore the house floor by floor": a short film that plays by itself while it is in sight, from the whole house to
// every room, and starts again. The four steps under it fill up as it plays. A press on one stops the film
// at that part, to look at it in peace: the whole film takes only four seconds. The play button goes on.
// It is a film and not a live model, so it runs smoothly on every phone. Whoever asked for less
// motion sees the first picture, and the film only after a press.
// The films: client/public/home/film/, made from the lifelike model with nepali-house/scripts/film_real.sh, film_join.mjs, film_write.py.
import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useNearScreen } from "../../hooks/useNearScreen.js";

// from: second at which the part begins; show: the second a press jumps to
const STEPS = [
  {
    title: "The whole house",
    text: "Seen from the street, the garden and above.",
    from: 0,
    show: 0,
  },
  { title: "Under the roof", text: "The top floor and the terrace.", from: 0.65, show: 1.2 },
  { title: "Floor by floor", text: "Each storey shown separately.", from: 1.7, show: 2.2 },
  { title: "Every room", text: "Walk through and measure any wall.", from: 2.7, show: 3.4 },
];
const END = 4;
const stepAt = (time) => STEPS.findLastIndex((step) => time >= step.from);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = () => window.matchMedia("(max-width: 47.99rem)").matches;

// home: the listing the model belongs to, once it is loaded
export default function HouseApart({ home }) {
  const [section, near] = useNearScreen(); // the film loads shortly before it comes into sight
  const film = useRef(null);
  const lines = useRef([]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [wanted, setWanted] = useState(() => !calm()); // the visitor's choice: play or pause
  const [src] = useState(() => `/home/film/four-${small() ? "small" : "large"}.mp4`);

  // Plays only while it is in sight
  useEffect(() => {
    const video = film.current;
    if (!video) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && wanted)
          video.play().catch(() => {}); // a phone that saves power
        else video.pause();
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [wanted, near]);

  // The lines over the steps fill with the film
  useEffect(() => {
    const video = film.current;
    if (!video) return undefined;
    let frame;
    const draw = () => {
      const time = video.currentTime;
      setStep(stepAt(time));
      lines.current.forEach((line, i) => {
        const { from } = STEPS[i];
        const to = STEPS[i + 1]?.from ?? END;
        const part = Math.min(1, Math.max(0, (time - from) / (to - from)));
        if (line) line.style.transform = `scaleX(${part})`;
      });
    };
    const run = () => {
      draw();
      frame = requestAnimationFrame(run);
    };
    const start = () => {
      setPlaying(true);
      cancelAnimationFrame(frame);
      run();
    };
    const stop = () => {
      setPlaying(false);
      cancelAnimationFrame(frame);
      draw();
    };
    video.addEventListener("play", start);
    video.addEventListener("pause", stop);
    video.addEventListener("seeked", draw);
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("play", start);
      video.removeEventListener("pause", stop);
      video.removeEventListener("seeked", draw);
    };
  }, [near]);

  function showPart(at) {
    if (!film.current) return;
    setWanted(false);
    film.current.pause();
    film.current.currentTime = at;
  }

  return (
    <section
      ref={section}
      aria-labelledby="apart-title"
      className="mx-2 mt-section overflow-hidden rounded-[2.5rem] bg-void text-white sm:mx-3"
    >
      <div className="wide relative py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <h2 id="apart-title" className="poster-2">
            Explore the house floor by floor
          </h2>
          {home && (
            <Button to={buildRoute(ROUTES.TOUR, { id: home.id })} variant="light">
              Open the 3D tour <Icon name="arrowRight" className="h-5 w-5" />
            </Button>
          )}
        </div>
        <div className="relative mx-auto mt-4 aspect-4/3 w-full max-w-[min(66rem,90svh)] lg:-mt-2">
          {near && (
            <video
              ref={film}
              src={src}
              poster="/home/film/poster.webp"
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Film: the house turns, the roof lifts, the floors move apart, then every room of the ground floor"
              className="apart-picture h-full w-full object-contain"
            />
          )}
          <button
            type="button"
            onClick={() => setWanted(!playing)}
            aria-label={playing ? "Pause the film" : "Play the film"}
            className="absolute right-0 bottom-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/12 ring-1 ring-white/15 transition-colors ring-inset hover:bg-white/22"
          >
            <Icon name={playing ? "pause" : "play"} className="h-5 w-5" />
          </button>
        </div>
        <ul className="mt-4 grid grid-cols-4 gap-2 sm:gap-6 lg:mt-2">
          {STEPS.map((each, i) => (
            <li key={each.title}>
              <button
                type="button"
                aria-current={i === step ? "step" : undefined}
                aria-label={each.title}
                onClick={() => showPart(each.show)}
                className="group/step block min-h-11 w-full rounded-sm pt-3 text-left"
              >
                <span className="block h-1 overflow-hidden rounded-full bg-white/18">
                  <span
                    ref={(node) => {
                      lines.current[i] = node;
                    }}
                    style={{ transform: "scaleX(0)" }}
                    className="block h-full origin-left rounded-full bg-sun"
                  />
                </span>
                <span
                  className={`mt-4 block text-lg font-medium transition-opacity duration-300 max-sm:hidden ${i === step ? "" : "opacity-60 group-hover/step:opacity-90"}`}
                >
                  {each.title}
                </span>
                <span
                  className={`block text-white/75 transition-opacity duration-300 max-sm:hidden ${i === step ? "" : "opacity-60"}`}
                >
                  {each.text}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {/* Phones: only the words of the part that plays */}
        <p aria-hidden="true" className="mt-1 min-h-14 sm:hidden">
          <span className="block text-lg font-medium">{STEPS[step].title}</span>
          <span className="block text-white/75">{STEPS[step].text}</span>
        </p>
      </div>
    </section>
  );
}
