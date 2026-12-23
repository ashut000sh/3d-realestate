// The search at the top of the home page. It only builds a link to the Search page.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DISTRICTS, LISTING_TYPE, searchFiltersToQuery } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Input, { Select } from "../../components/Input.jsx";
import Segmented from "../../components/Segmented.jsx";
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

export default function HomeSearch() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const set = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  function handleSubmit(event) {
    event.preventDefault();
    navigate(`${ROUTES.SEARCH}?${searchFiltersToQuery({ ...form, q: form.q.trim() })}`);
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-card bg-surface p-4 sm:p-6">
      <Segmented
        label="Type of home"
        value={form.type}
        // The prices belong to the type: start again when it changes
        onChange={(type) => setForm({ ...form, type, maxPrice: "" })}
        options={TYPES}
        className="sm:inline-flex"
      />
      <div className="mt-4 grid grid-cols-2 items-end gap-3 sm:gap-4 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr_auto]">
        <Input
          label="Location"
          name="q"
          icon="search"
          placeholder="Area or title"
          value={form.q}
          onChange={set}
          className="max-lg:col-span-2"
        />
        <Select label="District" name="district" value={form.district} onChange={set}>
          <option value="">All districts</option>
          {DISTRICTS.map((district) => (
            <option key={district}>{district}</option>
          ))}
        </Select>
        <Select label="Bedrooms" name="minBedrooms" value={form.minBedrooms} onChange={set}>
          <option value="">Any number</option>
          {BEDROOM_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Select
          label="Highest price"
          name="maxPrice"
          value={form.maxPrice}
          onChange={set}
          className="max-sm:col-span-2"
        >
          <option value="">Any price</option>
          {MAX_PRICES[form.type].map((price) => (
            <option key={price} value={price}>
              {formatPrice(price, form.type)}
            </option>
          ))}
        </Select>
        <Button type="submit" className="max-sm:col-span-2">
          <Icon name="search" /> Search
        </Button>
      </div>
    </form>
  );
}
