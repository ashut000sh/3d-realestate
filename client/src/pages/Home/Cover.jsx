// The first screen of the home page: the house (HouseCover.jsx), the title and the search at its foot.
// The search is closed at first: one glass button opens and closes the whole bar.
import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { searchFiltersToQuery } from "@realestate/shared";
import HouseCover from "../../components/HouseCover.jsx";
import Icon from "../../components/Icon.jsx";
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
    <HouseCover aria-labelledby="home-title" className="cover-under-header cover-soft">
      {(sun) => (
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <h1 id="home-title" className="poster poster-calm animate-arrive">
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
          <SearchToggle>
            <SearchDock
              up
              value={form}
              onChange={(changes) => setForm({ ...form, ...changes })}
              onSubmit={search}
              districts={districts}
            />
          </SearchToggle>
        </div>
      )}
    </HouseCover>
  );
}

// The button "Search homes" and, once it is pressed, the search bar under it
function SearchToggle({ children }) {
  const [open, setOpen] = useState(false);
  const barRef = useRef(null);
  const buttonRef = useRef(null);
  const id = useId();

  // With a mouse one can type at once. On phones the keyboard would cover the choices
  useEffect(() => {
    if (open && window.matchMedia("(pointer: fine)").matches) {
      barRef.current?.querySelector("input[role=combobox]")?.focus({ preventScroll: true });
    }
  }, [open]);

  function handleKeyDown(event) {
    // Escape closes an open list first, then the bar
    if (event.key !== "Escape" || !open || event.defaultPrevented) return;
    if (barRef.current?.querySelector("[aria-expanded=true]:not([aria-label])")) return;
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <div className="relative z-10 w-full" onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
        className="ios-glass flex h-14 animate-arrive items-center gap-3 pr-5 pl-5 text-lg font-medium transition-transform delay-300 active:scale-[0.98] max-sm:w-full"
      >
        <Icon name="search" className="h-5.5 w-5.5" />
        <span className="max-sm:flex-1 max-sm:text-left">Search homes</span>
        <Icon
          name="chevronDown"
          className={`h-5 w-5 text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div id={id} ref={barRef} className="mt-3 animate-rise">
          {children}
        </div>
      )}
    </div>
  );
}
