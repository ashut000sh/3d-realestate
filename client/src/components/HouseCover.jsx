// The house as large as the window, at the time of day it is in Nepal now. The name of the site
// stands in the sky behind it, in its own lettering (WordMark.jsx), white with a hint of the light. Every picture lies there twice, and the upper one is cut
// out along the roofs (.cover-cut in styles/index.css, client/public/home/cover-mask-*.webp).
// The pictures and the times: utils/daytime.js.
// <HouseCover aria-labelledby="home-title">{(sun) => <div>words {sun}</div>}</HouseCover>
//   sun: the panel in which the visitor moves the sun; word="404": another word in the sky
// <HouseStill />   the same picture in a frame of any size, without words (AuthLayout.jsx)
import { useRef, useState } from "react";
import { DAYTIMES, coverPicture, nowInNepal } from "../utils/daytime.js";
import SunPath from "./SunPath.jsx";
import WordMark from "./WordMark.jsx";

const NAMES = DAYTIMES.map((time) => time.name);

function Scene({ name, className = "", cut = false, ...props }) {
  return (
    <picture>
      <source
        media="(min-width: 768px) and (orientation: landscape)"
        srcSet={coverPicture(name, "wide").srcSet}
        sizes="max(100vw, 178svh)"
      />
      <img
        {...coverPicture(name, "tall")}
        sizes="100vw"
        alt=""
        className={`cover-scene ${cut ? "cover-cut" : ""} ${className}`}
        {...props}
      />
    </picture>
  );
}

// Copies of the letters, each a little deeper and darker, make them solid. We stand below and in the
// middle, so their lower sides show, and those towards the middle (--i: how far a letter is from it).
const DEPTH = Array.from({ length: 8 }, (_, n) => {
  const [x, y] = [-0.0011 * (n + 1), 0.0019 * (n + 1)].map((em) => em.toFixed(4));
  const far = Math.round((n / 7) * 100);
  return `calc(var(--i) * ${x}em) ${y}em 0 color-mix(in oklab, var(--near), var(--far) ${far}%)`;
}).join(", ");
const SOFT = "0 0.05em 0.1em rgb(8 17 15 / 0.2)"; // the shadow in the air behind them
// A and W lean away from each other: without this their gap looks twice as wide
const CLOSER = { AW: "-0.1em", WA: "-0.1em", AA: "-0.02em", AS: "-0.03em" };

const NAME = "Aawas";

// The letters in the light of one time of day (colours: [data-time] in styles/index.css). The name has
// its own lettering, other words ("404") are set in the font of the site
function Letters({ children, time, className = "" }) {
  if (children === NAME) {
    return (
      <div data-time={time} className={`cover-word ${className}`}>
        <WordMark className="cover-wordmark" />
      </div>
    );
  }
  const letters = (textShadow) =>
    [...children.toUpperCase()].map((letter, i, all) => (
      <span
        key={i}
        style={{
          "--i": i - (all.length - 1) / 2,
          marginLeft: CLOSER[(all[i - 1] ?? "") + letter],
          textShadow,
        }}
      >
        {letter}
      </span>
    ));
  return (
    <div data-time={time} className={`cover-word ${className}`}>
      <div className="cover-word-sides">{letters(`${DEPTH}, ${SOFT}`)}</div>
      <div className="cover-word-fronts">{letters()}</div>
    </div>
  );
}

export function HouseStill() {
  const [{ name }] = useState(() => nowInNepal());
  return (
    <div aria-hidden="true" className="cover-stage cover-still">
      <Scene name={name} fetchPriority="high" />
      {/* On phones the band is too low for the big name, and the logo stands there */}
      <div className="cover-name max-lg:hidden">
        <Letters time={name}>{NAME}</Letters>
      </div>
      <Scene name={name} cut />
    </div>
  );
}

export default function HouseCover({ children, word = NAME, className = "", ...props }) {
  const stageRef = useRef(null);
  const [now] = useState(() => nowInNepal());
  const [time, setTime] = useState(now.name);
  const [wanted, setWanted] = useState([now.name]); // pictures asked for: at first only one
  const [ready, setReady] = useState([]); // pictures that have arrived
  // The last picture stays until the chosen one is here, and lies under it while it fades in
  const [shown, setShown] = useState({ name: now.name, before: null });
  if (shown.name !== time && ready.includes(time)) setShown({ name: time, before: shown.name });

  function choose(name) {
    setTime(name);
    setWanted((all) => (all.includes(name) ? all : [...all, name]));
  }
  const fetchAll = () =>
    setWanted((all) =>
      all.length < NAMES.length ? [...all, ...NAMES.filter((name) => !all.includes(name))] : all,
    );
  // The name moves a little against the mouse, so that it stands behind the house (--x, --y: -1 to 1)
  function handlePointerMove({ pointerType, clientX, clientY }) {
    if (pointerType !== "mouse") return;
    const { style } = stageRef.current;
    style.setProperty("--x", ((clientX / window.innerWidth) * 2 - 1).toFixed(3));
    style.setProperty("--y", ((clientY / window.innerHeight) * 2 - 1).toFixed(3));
  }
  const layer = (name) => {
    if (name === shown.name) return "z-1 transition-opacity duration-1000";
    return name === shown.before ? "" : "opacity-0";
  };

  const sun = (
    <div className="glass w-full p-4 pb-3 sm:w-[21rem]">
      <p className="mb-1 flex justify-between px-1 text-sm">
        <span className="font-medium">The house today</span>
        <span className="text-white/80 tabular-nums">{now.clock} in Nepal</span>
      </p>
      <SunPath
        step={1}
        value={NAMES.indexOf(time)}
        onChange={(i) => choose(NAMES[i])}
        onNear={fetchAll}
      />
    </div>
  );

  return (
    <section className={`cover ${className}`} onPointerMove={handlePointerMove} {...props}>
      <div ref={stageRef} className="cover-stage">
        <div className="absolute inset-0 isolate">
          {wanted.map((name) => (
            <Scene
              key={name}
              name={name}
              className={layer(name)}
              fetchPriority={name === now.name ? "high" : undefined}
              onLoad={() => setReady((all) => [...all, name])}
            />
          ))}
        </div>
        <div aria-hidden="true" className="cover-name isolate">
          {wanted.map((name) => (
            <Letters key={name} time={name} className={layer(name)}>
              {word}
            </Letters>
          ))}
        </div>
        <div aria-hidden="true" data-time={shown.name} className="cover-mist" />
        <div className="absolute inset-0 isolate">
          {wanted.map((name) => (
            <Scene key={name} name={name} className={layer(name)} cut />
          ))}
        </div>
        <div aria-hidden="true" className="cover-shade" />
      </div>
      <div className="cover-words">{children(sun)}</div>
    </section>
  );
}
