// "The house comes apart": the model turns, the roof lifts, the floors move away from each other,
// while the visitor scrolls. These are 60 pictures (client/public/home/apart/), drawn one after the
// other. First every eighth is fetched, then those between, so that the movement is there early.
// Phones take smaller pictures and every second one. People who asked for less motion see four
// pictures and no movement.
import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";

const FRAMES = 60;
const file = (i, size) => `/home/apart/${size}-${String(i).padStart(2, "0")}.webp`;
const SCENES = [
  {
    from: 0,
    still: 6,
    title: "Turn the whole house",
    text: "See it from the street, the garden and above.",
  },
  {
    from: 0.22,
    still: 26,
    title: "Lift the roof",
    text: "Look into the top floor and over the terrace.",
  },
  {
    from: 0.46,
    still: 43,
    title: "Take the floors apart",
    text: "Every storey on its own, one above the other.",
  },
  { from: 0.8, still: 59, title: "Look into every room", text: "Then walk in and measure a wall." },
];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 0, 8, 16 ... then 4, 12 ... then the rest
function loadingOrder(step) {
  const order = [];
  for (let gap = 8 * step; gap >= step; gap /= 2) {
    for (let i = 0; i < FRAMES; i += gap) if (!order.includes(i)) order.push(i);
  }
  return [...order, FRAMES - 1];
}

// Draws the picture that belongs to how far the section is scrolled
function useScrolledPictures(section, canvas, off) {
  const [scene, setScene] = useState(0);
  useEffect(() => {
    if (off) return undefined;
    const small = window.matchMedia("(max-width: 63.99rem)").matches;
    const context = canvas.current.getContext("2d");
    const images = new Map();
    let [frame, at, started, gone] = [0, -1, false, false];

    const goal = () => {
      const { top, height } = section.current.getBoundingClientRect();
      const way = height - window.innerHeight;
      return way > 0 ? Math.min(1, Math.max(0, -top / way)) : 0;
    };
    const nearest = (wanted) => {
      let best = null;
      for (const i of images.keys()) {
        if (best === null || Math.abs(i - wanted) < Math.abs(best - wanted)) best = i;
      }
      return images.get(best);
    };
    function draw() {
      const image = nearest(Math.round(at * (FRAMES - 1)));
      const { width, height } = canvas.current;
      if (!image || !width) return;
      // On a phone the garden may run out of the picture, so that the house is not too small
      const fit = Math.min(width / image.naturalWidth, height / image.naturalHeight);
      const scale = small ? fit * 1.3 : fit;
      const [w, h] = [image.naturalWidth * scale, image.naturalHeight * scale];
      context.clearRect(0, 0, width, height);
      context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    }
    // Follows the scrolling a little softer than the wheel
    function follow() {
      frame = 0;
      const wanted = goal();
      at = at < 0 || Math.abs(wanted - at) < 0.001 ? wanted : at + (wanted - at) * 0.22;
      setScene(SCENES.findLastIndex((each) => at >= each.from));
      draw();
      if (at !== wanted) frame = requestAnimationFrame(follow);
    }
    const next = () => {
      frame ||= requestAnimationFrame(follow);
    };
    async function fetchAll() {
      started = true;
      const order = loadingOrder(small ? 2 : 1);
      // Six at a time, in this order
      const worker = async () => {
        while (order.length && !gone) {
          const i = order.shift();
          const image = new Image();
          image.src = file(i, small ? "small" : "large");
          await image.decode().then(
            () => images.set(i, image),
            () => {},
          );
          next();
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    }
    const fit = new ResizeObserver(([{ contentRect }]) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.current.width = Math.round(contentRect.width * ratio);
      canvas.current.height = Math.round(contentRect.height * ratio);
      draw();
    });
    fit.observe(canvas.current);
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) fetchAll();
      },
      { rootMargin: "120% 0px" },
    );
    near.observe(section.current);
    window.addEventListener("scroll", next, { passive: true });
    next();
    return () => {
      gone = true;
      fit.disconnect();
      near.disconnect();
      window.removeEventListener("scroll", next);
      cancelAnimationFrame(frame);
    };
  }, [section, canvas, off]);
  return scene;
}

// home: the listing the model belongs to, once it is loaded
export default function HouseApart({ home }) {
  const section = useRef(null);
  const canvas = useRef(null);
  const [still] = useState(calm);
  const scene = useScrolledPictures(section, canvas, still);
  const tour = home && (
    <Button to={buildRoute(ROUTES.TOUR, { id: home.id })} variant="sun" size="lg">
      Open the sample tour <Icon name="arrowRight" className="h-5 w-5" />
    </Button>
  );
  const note = (
    <p className="text-sm text-white/75">
      Sample home in Bungamati, made in Blender. Not a real scan or a real property.
    </p>
  );

  if (still) {
    return (
      <section
        aria-labelledby="apart-title"
        className="mx-2 mt-section rounded-[2.5rem] bg-void py-20 text-white sm:mx-3"
      >
        <div className="wide">
          <h2 id="apart-title" className="poster-2">
            Take the house apart
          </h2>
          <ol className="mt-12 grid gap-10 sm:grid-cols-2">
            {SCENES.map((each) => (
              <li key={each.title}>
                <img src={file(each.still, "large")} alt="" loading="lazy" className="w-full" />
                <h3 className="mt-4 text-2xl font-semibold tracking-tight">{each.title}</h3>
                <p className="mt-1 text-lg text-white/85">{each.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 flex flex-wrap items-center gap-6">
            {tour}
            {note}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={section}
      aria-labelledby="apart-title"
      className="relative mx-2 mt-section h-[420svh] overflow-clip rounded-[2.5rem] bg-void text-white sm:mx-3"
    >
      <div className="sticky top-0 isolate flex h-svh min-h-[34rem] flex-col overflow-clip">
        <canvas
          ref={canvas}
          role="img"
          aria-label="Model of the house: it turns, the roof lifts and the floors move apart"
          className="apart-picture absolute inset-x-0 top-header -z-10 h-[52svh] w-full lg:top-0 lg:right-0 lg:left-auto lg:aspect-4/3 lg:h-full lg:w-auto lg:max-w-[74%]"
        />
        <div className="wide mt-auto flex flex-col gap-8 pb-10 lg:my-auto lg:pb-0">
          <h2 id="apart-title" className="sr-only">
            Take the house apart
          </h2>
          <div className="grid max-w-md lg:max-w-lg">
            {SCENES.map((each, i) => (
              <div
                key={each.title}
                aria-hidden={i !== scene}
                className={`col-start-1 row-start-1 self-end transition duration-500 ease-soft lg:self-center ${
                  i === scene
                    ? ""
                    : i < scene
                      ? "-translate-y-8 opacity-0"
                      : "translate-y-8 opacity-0"
                }`}
              >
                <p className="poster-2">{each.title}</p>
                <p className="mt-4 text-lg text-white/85 lg:text-xl">{each.text}</p>
              </div>
            ))}
          </div>
          <ol aria-hidden="true" className="flex w-full max-w-60 gap-2">
            {SCENES.map((each, i) => (
              <li
                key={each.title}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === scene ? "flex-3 bg-sun" : "flex-1 bg-white/25"}`}
              />
            ))}
          </ol>
          <div className="flex flex-col items-start gap-4">
            {tour}
            <div className="max-w-xs">{note}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
