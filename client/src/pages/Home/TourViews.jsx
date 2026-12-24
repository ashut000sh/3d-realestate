// The home page's 3D tour section: three pictures taken inside a real tour of this site, and a
// button for each. The pictures are client/public/home/tour-*.webp: take them again when the
// tour looks different.
import { useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";

const VIEWS = [
  {
    name: "whole",
    title: "The whole house",
    text: "Turn it and look at it from every side.",
    alt: "Brick house with its garden and carport, seen from above in the 3D tour",
  },
  {
    name: "floor",
    title: "Each floor on its own",
    text: "Lift the floors apart to see how the rooms connect.",
    alt: "Ground floor without a roof: kitchen, dining table, living room and a bedroom",
  },
  {
    name: "inside",
    title: "Inside, room by room",
    text: "Walk through the rooms and measure the walls.",
    alt: "Dining table and living room behind a carved timber screen, seen from the entrance",
  },
];

// home: the listing the pictures show, once it is loaded
export default function TourViews({ home }) {
  const [chosen, setChosen] = useState(0);
  return (
    <section className="mt-section border-y border-border bg-surface" aria-labelledby="tour-title">
      <div className="wrap grid gap-x-8 gap-y-8 py-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-y-10 lg:py-28">
        <div className="lg:col-span-4">
          <h2 id="tour-title" className="section-title">
            Walk through it in 3D
          </h2>
          <p className="mt-3 max-w-md text-pretty text-muted lg:pr-4">
            A home with a 3D tour opens in your web browser, on a phone or a computer. There is
            nothing to install.
          </p>
        </div>

        <div className="lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
          <div className="relative aspect-16/10 overflow-hidden rounded-md bg-subtle">
            {VIEWS.map((view, i) => (
              <img
                key={view.name}
                src={`/home/tour-${view.name}-960.webp`}
                srcSet={`/home/tour-${view.name}-960.webp 960w, /home/tour-${view.name}-1600.webp 1600w`}
                sizes="(min-width: 1344px) 843px, (min-width: 1024px) 64vw, 100vw"
                width="1600"
                height="1000"
                alt={view.alt}
                aria-hidden={i !== chosen}
                loading="lazy"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-400 ${
                  i === chosen ? "" : "opacity-0"
                }`}
              />
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">
            Pictures from the sample tour of the house above, made in Blender.
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:col-span-4">
          <ul aria-label="Pictures of the tour">
            {VIEWS.map((view, i) => (
              <li key={view.name} className="border-t border-border last:border-b">
                <button
                  type="button"
                  aria-pressed={i === chosen}
                  onClick={() => setChosen(i)}
                  className={`w-full border-l-2 py-4 pr-2 pl-5 text-left transition-colors -outline-offset-2 ${
                    i === chosen
                      ? "border-primary"
                      : "border-transparent hover:border-control hover:bg-background"
                  }`}
                >
                  <span
                    className={`block text-lg font-medium tracking-tight ${i === chosen ? "text-primary" : ""}`}
                  >
                    {view.title}
                  </span>
                  <span className="mt-1 block text-pretty text-muted">{view.text}</span>
                </button>
              </li>
            ))}
          </ul>
          <div>
            {home ? (
              <Button to={buildRoute(ROUTES.TOUR, { id: home.id })}>
                <Icon name="cube" /> Open the sample tour
              </Button>
            ) : (
              <Button to={ROUTES.SEARCH}>Explore homes</Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
