// The house as large as the window, at the time of day it is in Nepal now. The name of the site
// stands in the sky behind it: every picture lies there twice, and the upper one is cut out along
// the roofs (.cover-cut in styles/index.css, client/public/home/cover-mask-*.webp).
// The pictures and the times: utils/daytime.js.
// <HouseCover aria-labelledby="home-title">{(sun) => <div>words {sun}</div>}</HouseCover>
//   sun: the panel in which the visitor moves the sun; word="४०४": another word in the sky
// <HouseStill />   the same picture in a frame of any size, without words (AuthLayout.jsx)
import { useState } from "react";
import { DAYTIMES, coverPicture, nowInNepal } from "../utils/daytime.js";
import SunPath from "./SunPath.jsx";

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

const Word = ({ children = "आवास" }) => (
  <span lang="ne" aria-hidden="true" className="cover-word">
    {children}
  </span>
);

export function HouseStill() {
  const [{ name }] = useState(() => nowInNepal());
  return (
    <div aria-hidden="true" className="cover-stage cover-still">
      <Scene name={name} fetchPriority="high" />
      <Word />
      <Scene name={name} cut />
    </div>
  );
}

export default function HouseCover({ children, word, className = "", ...props }) {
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
    <section className={`cover ${className}`} {...props}>
      <div className="cover-stage">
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
        <Word>{word}</Word>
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
