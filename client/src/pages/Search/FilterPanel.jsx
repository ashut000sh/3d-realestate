// Every search filter, in the drawer of the Search page. Owner: M3.
// Lists and tick boxes apply as soon as they change. Words, prices and the area apply when their box
// is left (so the page doesn't reload the results on every key press) and with the drawer's button.
import { useState } from "react";
import {
  DISTRICTS,
  FACING_LABEL,
  LISTING_TYPE,
  SQFT_PER,
  WATER_SUPPLY_LABEL,
  aanaToSqft,
  formatRoadWidth,
} from "@realestate/shared";
import { Checkbox } from "../../components/Choice.jsx";
import Icon from "../../components/Icon.jsx";
import Input, { Select } from "../../components/Input.jsx";
import Segmented from "../../components/Segmented.jsx";
import { BEDROOM_OPTIONS, PARKING_LABEL, ROAD_WIDTH_OPTIONS } from "../../utils/describeSearch.js";
import { LISTING_TYPE_LABEL, formatPrice } from "../../utils/formatPrice.js";

const AREA_UNITS = [
  { value: "sqft", label: "sq ft" },
  { value: "aana", label: "aana" },
];

const asOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const FACT_FILTERS = [
  { name: "minRoadWidth", label: "Road width", any: "Any width", options: ROAD_WIDTH_OPTIONS },
  {
    name: "waterSupply",
    label: "Water supply",
    any: "Any supply",
    options: asOptions(WATER_SUPPLY_LABEL),
  },
  { name: "facing", label: "Facing", any: "Any direction", options: asOptions(FACING_LABEL) },
  { name: "parking", label: "Parking", any: "With or without", options: asOptions(PARKING_LABEL) },
];

// A link can ask for a road width that is not in the list: show it instead of "Any width"
const withValue = (options, value) =>
  !value || options.some((option) => option.value === value)
    ? options
    : [...options, { value, label: `${formatRoadWidth(Number(value))} or more` }];

const sqftToAana = (sqft) => Math.round((sqft / SQFT_PER.aana) * 10) / 10;
const startDraft = ({ q, minPrice, maxPrice, minArea }, areaUnit) => ({
  q,
  minPrice,
  maxPrice,
  minArea: areaUnit === "aana" && minArea ? String(sqftToAana(Number(minArea))) : minArea,
  areaUnit,
});

// "Rs. 50,00,000 to Rs. 2,00,00,000": long numbers are hard to read in the boxes
function priceHint({ minPrice, maxPrice }) {
  const words = [
    minPrice && `from ${formatPrice(minPrice)}`,
    maxPrice && `up to ${formatPrice(maxPrice)}`,
  ].filter(Boolean);
  return words.length ? `Prices ${words.join(" ")}` : "";
}

function areaHint({ minArea, areaUnit }) {
  const area = Number(minArea);
  if (!(area > 0)) return "Homes without a stated area are not shown.";
  return areaUnit === "aana"
    ? `About ${new Intl.NumberFormat("en-IN").format(aanaToSqft(area))} sq ft`
    : `About ${sqftToAana(area)} aana`;
}

// filters: the Search page's URL filters as strings ("" = not set).
// minArea is always sq ft in the URL and the API. People may type it in aana instead:
// the unit switch only changes how the box is read, and we convert before applying.
// onChange(changes): merge these changes into the filters (and go back to page 1)
// id: for the button that sends the form, which stands outside it. onDone(): sent without a mistake.
export default function FilterPanel({ id, filters, onChange, onDone }) {
  const [draft, setDraft] = useState(() => startDraft(filters, "sqft"));
  const [errors, setErrors] = useState({});
  const factsChosen = FACT_FILTERS.filter(({ name }) => filters[name]).length;
  const [factsOpen, setFactsOpen] = useState(factsChosen > 0);

  // Back/forward or removing a filter changes the URL: show the new values in the boxes
  const applied = [filters.q, filters.minPrice, filters.maxPrice, filters.minArea].join("|");
  const [seen, setSeen] = useState(applied);
  if (seen !== applied) {
    setSeen(applied);
    setDraft(startDraft(filters, draft.areaUnit));
    setErrors({});
  }

  const set = (event) => {
    setDraft({ ...draft, [event.target.name]: event.target.value });
    setErrors({});
  };

  // Takes over what was typed. False when something is wrong with it.
  function apply() {
    const min = draft.minPrice === "" ? null : Number(draft.minPrice);
    const max = draft.maxPrice === "" ? null : Number(draft.maxPrice);
    const area = draft.minArea === "" ? null : Number(draft.minArea);
    const found = {};
    if (min !== null && min < 0) found.minPrice = "Enter 0 or more";
    if (max !== null && max < 0) found.maxPrice = "Enter 0 or more";
    if (min !== null && max !== null && min > max)
      found.maxPrice = "Must be higher than the first price";
    if (area !== null && !(area >= 0)) found.minArea = "Enter a number, 0 or more";
    setErrors(found);
    if (Object.keys(found).length > 0) return false;
    const typed = {
      q: draft.q.trim(),
      minPrice: draft.minPrice,
      maxPrice: draft.maxPrice,
      minArea:
        area === null
          ? ""
          : String(draft.areaUnit === "aana" ? aanaToSqft(area) : Math.round(area)),
    };
    if (Object.keys(typed).some((key) => typed[key] !== filters[key])) onChange(typed);
    return true;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (apply()) onDone();
  }

  function switchUnit(areaUnit) {
    if (areaUnit === draft.areaUnit) return;
    // Keep the same area when switching: 4 aana <-> 1369 sq ft
    const value = Number(draft.minArea);
    const minArea =
      draft.minArea === "" || Number.isNaN(value)
        ? draft.minArea
        : String(areaUnit === "aana" ? sqftToAana(value) : aanaToSqft(value));
    setDraft({ ...draft, areaUnit, minArea });
  }

  return (
    <form id={id} onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Input
        id={`${id}-q`}
        label="Area or title"
        name="q"
        icon="search"
        placeholder="For example Lakeside"
        value={draft.q}
        onChange={set}
        onBlur={apply}
      />
      <Select
        id={`${id}-type`}
        label="Type"
        name="type"
        value={filters.type}
        onChange={(e) => onChange({ type: e.target.value })}
      >
        <option value="">Any type</option>
        {Object.values(LISTING_TYPE).map((type) => (
          <option key={type} value={type}>
            {LISTING_TYPE_LABEL[type]}
          </option>
        ))}
      </Select>
      <Select
        id={`${id}-district`}
        label="District"
        name="district"
        value={filters.district}
        onChange={(e) => onChange({ district: e.target.value })}
      >
        <option value="">All districts</option>
        {DISTRICTS.map((district) => (
          <option key={district}>{district}</option>
        ))}
      </Select>
      <Select
        id={`${id}-bedrooms`}
        label="Bedrooms"
        name="minBedrooms"
        value={filters.minBedrooms}
        onChange={(e) => onChange({ minBedrooms: e.target.value })}
      >
        <option value="">Any number</option>
        {BEDROOM_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <fieldset>
        <div className="grid grid-cols-2 items-start gap-3">
          <legend className="sr-only">Price in rupees</legend>
          <Input
            id={`${id}-min`}
            label="Price from (Rs.)"
            name="minPrice"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Any"
            value={draft.minPrice}
            onChange={set}
            onBlur={apply}
            error={errors.minPrice}
          />
          <Input
            id={`${id}-max`}
            label="Price to (Rs.)"
            name="maxPrice"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Any"
            value={draft.maxPrice}
            onChange={set}
            onBlur={apply}
            error={errors.maxPrice}
          />
        </div>
        {priceHint(draft) && (
          <p className="mt-2 text-sm text-muted tabular-nums">{priceHint(draft)}</p>
        )}
      </fieldset>

      <div>
        <label htmlFor={`${id}-area`} className="label">
          Smallest area
        </label>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input
            id={`${id}-area`}
            name="minArea"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={draft.minArea}
            onChange={set}
            onBlur={apply}
            error={errors.minArea}
            placeholder="Any"
            aria-describedby={
              errors.minArea ? `${id}-area-note` : draft.minArea ? `${id}-area-hint` : undefined
            }
          />
          <Segmented
            label="Unit of the area"
            size="sm"
            value={draft.areaUnit}
            onChange={switchUnit}
            options={AREA_UNITS}
          />
        </div>
        {draft.minArea && !errors.minArea && (
          <p id={`${id}-area-hint`} className="mt-2 text-sm text-muted tabular-nums">
            {areaHint(draft)}
          </p>
        )}
      </div>

      <div className="rounded-card bg-background px-4">
        <h3>
          <button
            type="button"
            onClick={() => setFactsOpen(!factsOpen)}
            aria-expanded={factsOpen}
            aria-controls={`${id}-facts`}
            className="flex min-h-14 w-full items-center gap-3 rounded-md py-3 text-left transition-colors -outline-offset-2 hover:text-primary"
          >
            <span className="flex-1">
              <span className="block font-semibold">
                Property facts
                {factsChosen > 0 && (
                  <span className="font-normal tabular-nums"> ({factsChosen})</span>
                )}
              </span>
              <span className="block text-sm text-muted">Road, water, facing and parking</span>
            </span>
            <Icon
              name="chevronDown"
              className={`h-5 w-5 text-muted transition-transform ${factsOpen ? "rotate-180" : ""}`}
            />
          </button>
        </h3>
        <div id={`${id}-facts`} hidden={!factsOpen} className="space-y-6 pt-2 pb-5">
          <p className="text-sm text-muted">
            Homes without this information are not shown when you choose one of these filters.
          </p>
          {FACT_FILTERS.map(({ name, label, any, options }) => (
            <Select
              key={name}
              id={`${id}-${name}`}
              label={label}
              name={name}
              value={filters[name]}
              onChange={(e) => onChange({ [name]: e.target.value })}
            >
              <option value="">{any}</option>
              {withValue(options, filters[name]).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          ))}
        </div>
      </div>

      <Checkbox
        name="verifiedSeller"
        label="Verified sellers only"
        hint="Our team checked their documents in person"
        checked={filters.verifiedSeller === "true"}
        onChange={(e) => onChange({ verifiedSeller: e.target.checked ? "true" : "" })}
      />
    </form>
  );
}
