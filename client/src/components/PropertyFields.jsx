// The boxes for a property's details, used to list a new one and to edit one.
// <PropertyFields form={form} errors={errors} onChange={setForm} />
// form and errors: see utils/propertyForm.js.
import { DISTRICTS, FLOORS, LISTING_TYPE, formatLocalArea } from "@realestate/shared";
import { LISTING_TYPE_LABEL, formatPrice } from "../utils/formatPrice.js";
import Input, { Select, Textarea } from "./Input.jsx";

const PRICE_LABEL = {
  [LISTING_TYPE.SALE]: "Price in rupees",
  [LISTING_TYPE.RENT]: "Rent per month in rupees",
  [LISTING_TYPE.SHORT_STAY]: "Price per night in rupees",
};

export default function PropertyFields({ form, errors, onChange }) {
  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => onChange({ ...form, [name]: event.target.value }),
  });
  const number = (name) => ({ ...field(name), type: "number", min: "0", inputMode: "numeric" });
  const area = Number(form.areaSqft);
  const price = Number(form.price);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        label="Title"
        hint="For example: 3BHK house in Budhanilkantha"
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
          label="Area in sq ft"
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
        hint="Tell buyers about parking, water supply and road access."
        rows={5}
        className="sm:col-span-2"
        {...field("description")}
      />
    </div>
  );
}
