// The five districts as equal photo tiles, each with a small glass label: its name and how many homes are live.
// Phones and tablets: a row to swipe.
// Districts without a home at the moment are left out, and the others share the row.
// known: { Kathmandu: { total, photo } }, null until it is counted
import { Link } from "react-router-dom";
import { DISTRICTS } from "@realestate/shared";
import Photo from "../../components/Photo.jsx";
import { ROUTES } from "../../constants/routes.js";

export default function Districts({ known }) {
  const shown = DISTRICTS.filter((district) => known?.[district]?.total !== 0);
  if (shown.length === 0) return null;
  return (
    <section className="mt-section" aria-labelledby="districts-title">
      <div className="wide">
        <h2 id="districts-title" className="text-3xl font-semibold tracking-tight lg:text-4xl">
          Choose your part of Nepal
        </h2>
      </div>
      <ul className="wide scroll-row mt-6 flex gap-4 max-lg:snap-x max-lg:snap-mandatory max-lg:scroll-px-4 max-lg:overflow-x-auto sm:max-lg:scroll-px-8 lg:mt-8">
        {shown.map((district) => {
          const { total, photo } = known?.[district] ?? {};
          return (
            <li
              key={district}
              className="min-w-0 max-lg:shrink-0 max-lg:basis-56 max-lg:snap-start lg:flex-1"
            >
              <Link
                to={`${ROUTES.SEARCH}?district=${district}`}
                className="group/tile relative isolate block aspect-4/5 overflow-hidden rounded-hero bg-subtle"
              >
                {photo && (
                  <Photo
                    src={photo}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 ease-soft motion-safe:group-hover/tile:scale-[1.04]"
                  />
                )}
                <span className="absolute inset-x-3 bottom-3 z-0">
                  <span className="ios-glass flex h-13 items-center justify-between gap-2 px-5">
                    <span className="font-semibold">{district}</span>
                    <span className="text-sm text-text/75 tabular-nums">
                      {typeof total === "number"
                        ? `${total} ${total === 1 ? "home" : "homes"}`
                        : ""}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
