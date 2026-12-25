// The first screen of the home page: the house (HouseCover.jsx), the title and the search at its foot.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { searchFiltersToQuery } from "@realestate/shared";
import HouseCover from "../../components/HouseCover.jsx";
import SearchDock from "../../components/SearchDock.jsx";
import { ROUTES } from "../../constants/routes.js";

const EMPTY = { type: "", q: "", district: "", maxPrice: "", minBedrooms: "" };

// homes: how many are live, once it is known; districts: { Kathmandu: { total } }
export default function Cover({ homes, districts }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const search = (q, more) =>
    navigate(`${ROUTES.SEARCH}?${searchFiltersToQuery({ ...form, ...more, q })}`);
  return (
    <HouseCover aria-labelledby="home-title" className="cover-under-header">
      {(sun) => (
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <h1 id="home-title" className="poster animate-arrive">
              Step inside
              <br />
              before you visit
            </h1>
            <p className="mt-4 animate-arrive text-lg font-medium text-white/90 delay-100 lg:text-xl">
              {homes ? `${homes} homes in Nepal` : "Homes in Nepal"} for sale, for rent and for
              short stays.
            </p>
          </div>
          <div className="w-full animate-arrive delay-200 max-lg:order-last sm:w-auto">{sun}</div>
          {/* In front of the sun, which comes below it on phones: the suggestions lie over it */}
          <div className="z-10 w-full animate-arrive delay-300">
            <SearchDock
              up
              value={form}
              onChange={(changes) => setForm({ ...form, ...changes })}
              onSubmit={search}
              districts={districts}
            />
            <p className="mt-3 px-3 text-sm text-white/80">
              The house in the picture is a sample home, made in Blender. Not a real scan or a real
              property.
            </p>
          </div>
        </div>
      )}
    </HouseCover>
  );
}
