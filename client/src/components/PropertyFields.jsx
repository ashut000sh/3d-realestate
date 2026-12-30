// The boxes for a property's details, used to list a new one and to edit one.
// <PropertyFields form={form} errors={errors} onChange={setForm} />
// form and errors: see utils/propertyForm.js.
import {
  AMENITY_LABEL,
  DISTRICTS,
  FACING_LABEL,
  FLOORS,
  FURNISHING_LABEL,
  LISTING_TYPE,
  ROAD_TYPE_LABEL,
  WATER_SUPPLY_LABEL,
  bsYearToAd,
  feetToMetres,
  formatLocalArea,
} from "@realestate/shared";
import { LISTING_TYPE_LABEL, formatPrice } from "../utils/formatPrice.js";
import { toggleItem } from "../utils/propertyForm.js";
import { Checkbox } from "./Choice.jsx";
import Input, { Select, Textarea } from "./Input.jsx";

const PRICE_LABEL = {
  [LISTING_TYPE.SALE]: "Price in rupees",
  [LISTING_TYPE.RENT]: "Rent per month in rupees",
  [LISTING_TYPE.SHORT_STAY]: "Price per night in rupees",
};

const options = (labels) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

// Several to tick, from a list of labels
function TickList({ name, legend, labels, chosen, onChange, columns }) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="label">
        {legend} <span className="font-normal text-muted">(tick all that apply)</span>
      </legend>
      <div className={`grid gap-3 ${columns}`}>
        {Object.entries(labels).map(([item, label]) => (
          <Checkbox
            key={item}
            name={name}
            label={label}
            checked={chosen.includes(item)}
            onChange={(event) =>
              onChange(toggleItem(Object.keys(labels), chosen, item, event.target.checked))
            }
          />
        ))}
      </div>
    </fieldset>
  );
}

export default function PropertyFields({ form, errors, onChange }) {
  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => onChange({ ...form, [name]: event.target.value }),
  });
  const number = (name) => ({ ...field(name), type: "number", min: "0", inputMode: "numeric" });
  const area = Number(form.areaSqft);
  const land = Number(form.landAreaSqft);
  const price = Number(form.price);
  const roadWidth = Number(form.roadWidthFt);
  const yearBuilt = Number(form.yearBuiltBs);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        label="Title"
        hint="For example: Brick house with garden, Kirtipur"
        className="sm:col-span-2"
        {...field("title")}
      />
      <Select label="Type" {...field("type")}>
        {Object.values(LISTING_TYPE).map((type) => (
          <option key={type} value={type}>
            {LISTING_TYPE_LABEL[type]}
          </option>
        ))}
      </Select>
      <Input
        label={PRICE_LABEL[form.type]}
        hint={price > 0 ? formatPrice(price, form.type) : undefined}
        {...number("price")}
      />
      <Select label="District" {...field("district")}>
        {DISTRICTS.map((district) => (
          <option key={district} value={district}>
            {district}
          </option>
        ))}
      </Select>
      <Input label="Address" optional hint="Ward, area or landmark" {...field("address")} />
      <div className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-4">
        <Input label="Bedrooms" {...number("bedrooms")} />
        <Input label="Bathrooms" {...number("bathrooms")} />
        <Input
          label="Built-up area in sq ft"
          hint={area > 0 ? formatLocalArea(area, form.district) : undefined}
          {...number("areaSqft")}
        />
        <Select label="Floors" {...field("floors")}>
          {Array.from({ length: FLOORS.MAX - FLOORS.MIN + 1 }, (_, i) => FLOORS.MIN + i).map(
            (floors) => (
              <option key={floors} value={floors}>
                {floors}
              </option>
            ),
          )}
        </Select>
      </div>
      <Textarea
        label="Description"
        optional
        hint="Describe the rooms, the light and the neighbourhood."
        rows={5}
        className="sm:col-span-2"
        {...field("description")}
      />

      <div
        role="group"
        aria-labelledby="property-facts"
        className="mt-2 rounded-card bg-background p-4 sm:col-span-2 sm:p-6"
      >
        <h3 id="property-facts" className="text-xl font-semibold tracking-tight">
          Property facts <span className="font-normal text-muted">(optional)</span>
        </h3>
        <p className="mt-1 text-muted">
          Buyers ask for these first and can search by them. What you leave empty is shown as
          &ldquo;Not provided&rdquo;.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Input
            label="Land area in sq ft"
            hint={
              land > 0
                ? formatLocalArea(land, form.district)
                : "The entire plot, not only the house"
            }
            {...number("landAreaSqft")}
          />
          <Select label="Furnishing" {...field("furnishing")}>
            <option value="">Not provided</option>
            {options(FURNISHING_LABEL)}
          </Select>
          <Input
            label="Road width in feet"
            hint={
              roadWidth > 0
                ? `About ${feetToMetres(roadWidth)} metres`
                : "The road in front of the property"
            }
            {...number("roadWidthFt")}
            step="any"
            inputMode="decimal"
          />
          <Select label="Road type" {...field("roadType")}>
            <option value="">Not provided</option>
            {options(ROAD_TYPE_LABEL)}
          </Select>
          <TickList
            name="waterSupply"
            legend="Water supply"
            labels={WATER_SUPPLY_LABEL}
            chosen={form.waterSupply}
            onChange={(waterSupply) => onChange({ ...form, waterSupply })}
            columns="sm:grid-cols-2"
          />
          <Select
            label="Facing direction"
            hint="The side of the main entrance"
            {...field("facing")}
          >
            <option value="">Not provided</option>
            {options(FACING_LABEL)}
          </Select>
          <Input
            label="Year built in BS"
            hint={
              yearBuilt >= 1000 ? `${bsYearToAd(yearBuilt)} AD` : "Bikram Sambat, for example 2075"
            }
            {...number("yearBuiltBs")}
          />
          <Input
            label="Car parking spaces"
            hint="Enter 0 if there are none"
            {...number("carParking")}
          />
          <Input
            label="Bike parking spaces"
            hint="Enter 0 if there are none"
            {...number("bikeParking")}
          />
          <TickList
            name="amenities"
            legend="Amenities"
            labels={AMENITY_LABEL}
            chosen={form.amenities}
            onChange={(amenities) => onChange({ ...form, amenities })}
            columns="grid-cols-2 lg:grid-cols-3"
          />
        </div>
      </div>
    </div>
  );
}
