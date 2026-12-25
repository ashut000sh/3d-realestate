// Five tall pictures side by side, one for each district. The one under the pointer (or the keyboard)
// opens up and the others make room. Phones and tablets: a row to swipe.
// known: { Kathmandu: { total, photo } }, null until it is counted
import { useState } from "react";
import { Link } from "react-router-dom";
import { DISTRICTS } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES } from "../../constants/routes.js";

const AREAS = {
  Kathmandu: "From Thamel to Budhanilkantha",
  Lalitpur: "Patan and the towns to the south",
  Bhaktapur: "The old city, Thimi and Suryabinayak",
  Kaski: "Pokhara and Phewa Lake",
  Chitwan: "Bharatpur and Sauraha",
};

export default function Districts({ known }) {
  const [open, setOpen] = useState(DISTRICTS[0]);
  return (
    <section className="mt-section" aria-labelledby="districts-title">
      <div className="wide">
        <h2 id="districts-title" className="poster-2 max-w-3xl">
          Choose your part of Nepal
        </h2>
      </div>
      <ul className="wide mt-10 flex gap-3 max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:[scrollbar-width:none] lg:h-[34rem]">
        {DISTRICTS.map((district) => {
          const { total, photo } = known?.[district] ?? {};
          const isOpen = open === district;
          return (
            <li
              key={district}
              onPointerEnter={() => setOpen(district)}
              onFocus={() => setOpen(district)}
              className={`min-w-0 transition-[flex-grow] duration-700 ease-soft max-lg:shrink-0 max-lg:basis-[78%] max-lg:snap-center sm:max-lg:basis-[44%] lg:basis-0 ${
                isOpen ? "lg:grow-[3.4]" : "lg:grow"
              }`}
            >
              <Link
                to={`${ROUTES.SEARCH}?district=${district}`}
                className="group/tile relative isolate flex h-[26rem] flex-col justify-end overflow-hidden rounded-[2rem] bg-void text-white lg:h-full"
              >
                {photo && (
                  <Photo
                    src={photo}
                    alt=""
                    loading="lazy"
                    className={`absolute inset-0 -z-10 h-full w-full object-cover transition duration-1000 ease-soft ${
                      isOpen ? "" : "lg:brightness-75"
                    }`}
                  />
                )}
                <span aria-hidden="true" className="tile-shade absolute inset-0 -z-10" />
                <span className="flex items-end justify-between gap-4 p-6 lg:p-7">
                  <span className="min-w-0">
                    <span className="block text-3xl font-semibold tracking-tight">{district}</span>
                    <span className="mt-1 block text-white/85 tabular-nums">
                      {typeof total === "number"
                        ? `${total} ${total === 1 ? "home" : "homes"}`
                        : " "}
                    </span>
                    <span
                      className={`block overflow-hidden text-lg whitespace-nowrap text-white/85 transition-all duration-500 ${
                        isOpen ? "lg:mt-3 lg:max-h-8 lg:opacity-100" : "lg:max-h-0 lg:opacity-0"
                      } max-lg:hidden`}
                    >
                      {AREAS[district]}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sun text-void transition duration-500 ${
                      isOpen ? "" : "lg:scale-0"
                    }`}
                  >
                    <Icon name="arrowRight" className="h-5 w-5" />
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
