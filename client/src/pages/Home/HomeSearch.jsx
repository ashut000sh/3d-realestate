// The search at the top of the home page. It only builds a link to the Search page.
// Computers: one slim bar. Phones: type and place first, the other filters on request.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE, searchFiltersToQuery } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES } from "../../constants/routes.js";
import { BEDROOM_OPTIONS } from "../../utils/describeSearch.js";
import { LISTING_TYPE_LABEL, formatPrice } from "../../utils/formatPrice.js";

// Highest prices to choose from (rent: for a month, short stay: for a night)
const MAX_PRICES = {
  [LISTING_TYPE.SALE]: [1_00_00_000, 2_00_00_000, 3_00_00_000, 5_00_00_000, 10_00_00_000],
  [LISTING_TYPE.RENT]: [20_000, 35_000, 50_000, 1_00_000, 2_00_000],
  [LISTING_TYPE.SHORT_STAY]: [3_000, 5_000, 10_000, 20_000],
};

const TYPES = Object.values(LISTING_TYPE).map((value) => ({
  value,
  label: LISTING_TYPE_LABEL[value],
}));

const EMPTY = { type: LISTING_TYPE.SALE, q: "", district: "", maxPrice: "", minBedrooms: "" };

// One field of the bar: the label stands inside, above the value. The whole cell can be pressed.
const CELL =
  "relative rounded-md transition-colors hover:bg-subtle has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-primary lg:mx-1";
const CELL_LABEL = "pointer-events-none absolute top-3 left-4 text-sm text-muted";
const CELL_FIELD =
  "h-18 w-full appearance-none rounded-md bg-transparent pt-7 pr-9 pb-1 pl-4 text-base font-medium text-ellipsis outline-none";

function SelectCell({ name, label, value, onChange, children, className = "" }) {
  return (
    <div className={className}>
      <div className={CELL}>
        <label htmlFor={name} className={CELL_LABEL}>
          {label}
        </label>
        <select id={name} name={name} value={value} onChange={onChange} className={CELL_FIELD}>
          {children}
        </select>
        <Icon
          name="chevronDown"
          className="pointer-events-none absolute top-8 right-3 h-5 w-5 text-muted"
        />
      </div>
    </div>
  );
}

export default function HomeSearch() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [more, setMore] = useState(false); // phones: district, bedrooms and price open
  const set = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  // The prices belong to the type: start again when it changes
  const setType = (event) => setForm({ ...form, type: event.target.value, maxPrice: "" });

  function handleSubmit(event) {
    event.preventDefault();
    navigate(`${ROUTES.SEARCH}?${searchFiltersToQuery({ ...form, q: form.q.trim() })}`);
  }

  const extra = `max-lg:col-span-2 max-lg:border-t max-lg:border-border ${more ? "" : "max-lg:hidden"}`;

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label="Homes"
      className="grid grid-cols-[0.8fr_1fr] rounded-card border border-border bg-surface lg:grid-cols-[0.9fr_1.35fr_1fr_1fr_1.15fr_auto] lg:items-center lg:divide-x lg:divide-border lg:p-2"
    >
      <SelectCell name="type" label="Type" value={form.type} onChange={setType}>
        {TYPES.map((type) => (
          <option key={type.value} value={type.value}>
            {type.label}
          </option>
        ))}
      </SelectCell>
      <div className="max-lg:border-l max-lg:border-border">
        <div className={CELL}>
          <label htmlFor="q" className={CELL_LABEL}>
            Location
          </label>
          <input
            id="q"
            name="q"
            value={form.q}
            onChange={set}
            placeholder="Area or title"
            className={`${CELL_FIELD} placeholder:font-normal placeholder:text-muted`}
          />
        </div>
      </div>
      <SelectCell
        name="district"
        label="District"
        value={form.district}
        onChange={set}
        className={extra}
      >
        <option value="">All</option>
        {DISTRICTS.map((district) => (
          <option key={district}>{district}</option>
        ))}
      </SelectCell>
      <SelectCell
        name="minBedrooms"
        label="Bedrooms"
        value={form.minBedrooms}
        onChange={set}
        className={extra}
      >
        <option value="">Any</option>
        {BEDROOM_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </SelectCell>
      <SelectCell
        name="maxPrice"
        label="Highest price"
        value={form.maxPrice}
        onChange={set}
        className={extra}
      >
        <option value="">Any</option>
        {MAX_PRICES[form.type].map((price) => (
          <option key={price} value={price}>
            {formatPrice(price, form.type)}
          </option>
        ))}
      </SelectCell>
      <button
        type="button"
        onClick={() => setMore(!more)}
        aria-expanded={more}
        className="col-span-2 flex h-13 items-center gap-2 border-t border-border px-4 font-medium text-primary lg:hidden"
      >
        {more ? "Fewer filters" : "More filters"}
        <Icon
          name="chevronDown"
          className={`h-5 w-5 transition-transform ${more ? "rotate-180" : ""}`}
        />
      </button>
      <div className="max-lg:col-span-2 max-lg:p-4 max-lg:pt-0 lg:pl-2">
        <Button type="submit" size="lg" className="w-full lg:h-16">
          <Icon name="search" /> Search
        </Button>
      </div>
    </form>
  );
}
