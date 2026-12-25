// The search bar of Home and Explore: buy, rent or stay, the place, and three choices that open their
// own list. Phones and tablets: the place in the bar, the other choices on request. The choices are ordinary radio
// buttons (Pick), so the keyboard and screen readers know them.
// <SearchDock up value={form} onChange={set} onSubmit={go} districts={known} />
//   Home: lists open upwards
// <SearchDock value={filters} onChange={update} onSubmit={...} onAll={openDrawer} count={2} />
//   Explore: lists open downwards, a button for all other filters
//   value: { type, q, district, minBedrooms, maxPrice }; onChange gets what changed;
//   onSubmit(words, more): search now; more is { district } when a district was suggested and taken
//   districts: { Kathmandu: { total } }, once they are counted
import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE } from "@realestate/shared";
import { ROUTES, buildRoute } from "../constants/routes.js";
import { useDismiss } from "../hooks/useDismiss.js";
import { MAX_PRICES } from "../utils/describeSearch.js";
import { formatCompactPrice } from "../utils/formatPrice.js";
import Icon from "./Icon.jsx";
import PlaceInput from "./PlaceInput.jsx";

const TYPES = [
  { value: "", label: "All" },
  { value: LISTING_TYPE.SALE, label: "Buy" },
  { value: LISTING_TYPE.RENT, label: "Rent" },
  { value: LISTING_TYPE.SHORT_STAY, label: "Stay" },
];
const ROOMS = ["", "1", "2", "3", "4", "5"];

// One part of the bar: its name, what is chosen, and the choices in a panel above it
function Pick({ label, shown, wide = false, up = false, children }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();
  return (
    <div ref={ref} className="relative max-xl:contents">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
        className={`flex h-16 w-full items-center justify-between gap-3 rounded-card px-4 text-left transition-colors hover:bg-background xl:px-5 ${open ? "bg-background" : ""}`}
      >
        <span className="min-w-0">
          <span className="block text-sm text-muted">{label}</span>
          <span className="block truncate font-semibold ">{shown}</span>
        </span>
        <Icon
          name="chevronDown"
          className={`h-5 w-5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          id={id}
          // Takes the focus when a choice is pressed. Else it goes to the page around, which closes this
          tabIndex={-1}
          className={`z-20 animate-rise rounded-hero outline-none bg-surface p-3 text-text xl:absolute xl:left-0 xl:shadow-lift xl:ring-1 xl:ring-ink/8 ${wide ? "xl:w-[26rem]" : "xl:w-80"} ${up ? "xl:bottom-[calc(100%+1.25rem)]" : "xl:top-[calc(100%+1rem)]"}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

function Choices({ legend, name, value, onChange, items, className = "" }) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className={`grid gap-1.5 ${className}`}>
        {items.map((item) => (
          <label
            key={item.value}
            className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-md px-4 font-medium ring-1 ring-ink/10 transition ring-inset hover:ring-ink/40 has-checked:bg-ink has-checked:text-on-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-1 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name={name}
              value={item.value}
              checked={value === item.value}
              onChange={() => onChange(item.value)}
              onClick={(event) => event.detail > 0 && onChange(item.value, true)}
              className="sr-only"
            />
            <span>{item.label}</span>
            {item.note && <span className="text-sm opacity-70">{item.note}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function SearchDock({
  value,
  onChange,
  onSubmit,
  districts,
  up = false,
  onAll,
  count = 0,
}) {
  const navigate = useNavigate();
  const [words, setWords] = useState(value.q);
  const [more, setMore] = useState(false); // phones on the home page: the other choices
  const price = (rupees) => (rupees ? `Up to ${formatCompactPrice(rupees)}` : "Any");
  const prices = MAX_PRICES[value.type] ?? MAX_PRICES[LISTING_TYPE.SALE];
  // A price from a link or from "All filters" that is not in the list is shown as well
  const allPrices =
    value.maxPrice && !prices.includes(Number(value.maxPrice))
      ? [...prices, Number(value.maxPrice)]
      : prices;
  const phones = more ? "" : "max-xl:hidden";
  // A suggestion was taken: a home opens, a place is searched at once
  function pick({ kind, label, id }) {
    if (kind === "home") navigate(buildRoute(ROUTES.LISTING, { id }));
    else if (kind === "district") onSubmit("", { district: label });
    else onSubmit(label);
  }
  const choose = (name, close) => (chosen, done) => {
    onChange({ [name]: chosen });
    if (done) close();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(words.trim());
      }}
      role="search"
      aria-label="Homes"
      className={`grid gap-2 rounded-hero bg-surface p-2.5 text-text shadow-lift ring-1 ring-ink/6 xl:items-center ${
        onAll
          ? "xl:grid-cols-[auto_minmax(0,1.3fr)_repeat(3,minmax(0,1fr))_auto_auto]"
          : "xl:grid-cols-[auto_minmax(0,1.5fr)_repeat(3,minmax(0,1fr))_auto]"
      }`}
    >
      <div
        role="group"
        aria-label="Type"
        className={`flex rounded-card bg-background p-1.5 max-xl:order-2 ${up ? phones : ""}`}
      >
        {TYPES.map((type) => (
          <button
            key={type.value}
            type="button"
            aria-pressed={value.type === type.value}
            // The prices belong to the type: start again when it changes
            onClick={() => onChange({ type: type.value, maxPrice: "" })}
            className="h-13 rounded-md px-5 font-semibold text-muted transition-colors hover:text-text aria-pressed:bg-ink aria-pressed:text-on-ink max-xl:h-11 max-xl:flex-1 max-xl:px-0"
          >
            {type.label}
          </button>
        ))}
      </div>

      <div className="relative flex items-center gap-2 max-xl:order-1 xl:static">
        <PlaceInput value={words} onChange={setWords} onPick={pick} up={up} />
        <button
          type="button"
          aria-expanded={onAll ? undefined : more}
          aria-label={onAll ? "All filters" : "More choices"}
          onClick={onAll ?? (() => setMore(!more))}
          className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-background transition-colors aria-expanded:bg-ink aria-expanded:text-on-ink xl:hidden"
        >
          <Icon name="filter" className="h-5 w-5" />
          <Count value={count} className="absolute -top-1.5 -right-1.5" />
        </button>
        <button
          type="submit"
          aria-label="Search"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-sun text-void xl:hidden"
        >
          <Icon name="arrowRight" className="h-6 w-6" />
        </button>
      </div>

      <div className={`max-xl:order-3 max-xl:grid xl:contents ${phones}`}>
        <Pick label="District" shown={value.district || "All"} wide up={up}>
          {(close) => (
            <Choices
              legend="District"
              name="dock-district"
              value={value.district}
              onChange={choose("district", close)}
              items={[
                { value: "", label: "All districts" },
                ...DISTRICTS.map((name) => ({
                  value: name,
                  label: name,
                  note: districts?.[name]?.total,
                })),
              ]}
              className="sm:grid-cols-2"
            />
          )}
        </Pick>
        <Pick
          label="Bedrooms"
          shown={value.minBedrooms ? `${value.minBedrooms} or more` : "Any"}
          up={up}
        >
          {(close) => (
            <Choices
              legend="Bedrooms, at least"
              name="dock-bedrooms"
              value={value.minBedrooms}
              onChange={choose("minBedrooms", close)}
              items={ROOMS.map((rooms) => ({
                value: rooms,
                label: rooms ? `${rooms} or more` : "Any",
              }))}
              className="grid-cols-2"
            />
          )}
        </Pick>
        <Pick label="Price" shown={price(value.maxPrice)} up={up}>
          {(close) => (
            <Choices
              legend="Highest price"
              name="dock-price"
              value={value.maxPrice}
              onChange={choose("maxPrice", close)}
              items={["", ...allPrices.map(String)].map((rupees) => ({
                value: rupees,
                label: price(rupees),
              }))}
            />
          )}
        </Pick>
      </div>

      {onAll && (
        <button
          type="button"
          onClick={onAll}
          className="flex h-16 items-center gap-2 rounded-card px-5 font-semibold whitespace-nowrap transition-colors hover:bg-background max-xl:hidden"
        >
          <Icon name="filter" className="h-5 w-5" /> All filters
          <Count value={count} />
        </button>
      )}
      <button
        type="submit"
        aria-label={up ? undefined : "Search"}
        className={`inline-flex h-16 items-center justify-center gap-3 rounded-card bg-sun text-lg font-semibold text-void transition hover:bg-ink hover:text-on-ink max-xl:hidden motion-safe:active:scale-[0.98] ${up ? "px-8" : "w-16"}`}
      >
        <Icon name="search" className="h-5 w-5" /> {up && "Search"}
      </button>
    </form>
  );
}

function Count({ value, className = "" }) {
  if (!value) return null;
  return (
    <span
      className={`flex h-6 min-w-6 items-center justify-center rounded-full bg-ink px-1.5 text-sm font-semibold text-on-ink tabular-nums ${className}`}
    >
      {value}
    </span>
  );
}
