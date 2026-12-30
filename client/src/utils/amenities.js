// The amenities of a home with their icons, for the Listing page and the seller's form.
//   amenityTiles(listing) -> [{ key: "bedroom", icon: "bed", label: "Bedroom" }, ...]
// Rooms and water that are already facts of the listing (bedrooms, bathrooms, parking, drinking and
// boring water) come from there, so that a seller never has to give them twice.
// An empty list: the seller has not said.
import { AMENITY_LABEL } from "@realestate/shared";

const ICON = {
  living_room: "sofa",
  kitchen: "pot",
  dining_room: "cutlery",
  puja_room: "lamp",
  study: "book",
  laundry: "washer",
  store_room: "box",
  balcony: "balcony",
  terrace: "parasol",
  garden: "sprout",
  garage: "garage",
  swimming_pool: "pool",
  lift: "lift",
  air_conditioning: "airCon",
  hot_water: "flame",
  water_tank: "tank",
  internet: "wifi",
  security_camera: "cctv",
  power_backup: "battery",
  solar_power: "solar",
  rainwater: "rain",
  ev_charger: "bolt",
  earthquake_resistant: "quake",
};

export function amenityTiles(listing) {
  if (!listing.amenities?.length) return [];
  const water = listing.waterSupply ?? [];
  const own = listing.amenities.map((key) => ({
    key,
    icon: ICON[key] ?? "check",
    label: AMENITY_LABEL[key],
  }));
  return [
    listing.bedrooms > 0 && { key: "bedroom", icon: "bed", label: "Bedroom" },
    listing.bathrooms > 0 && { key: "bathroom", icon: "bath", label: "Bathroom" },
    ...own,
    (listing.carParking > 0 || listing.bikeParking > 0) && {
      key: "parking",
      icon: "car",
      label: "Parking",
    },
    water.includes("municipal") && { key: "drinking", icon: "tap", label: "Drinking water" },
    water.includes("boring") && { key: "boring", icon: "pump", label: "Borehole water" },
  ].filter(Boolean);
}
