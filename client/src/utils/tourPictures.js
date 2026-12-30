// Pictures that belong to the sample tours in client/public/tours, by the listing's tourUrl.
//   preview: a picture taken inside that tour, 16:9, in two widths (tours/previews/*.webp).
//            Take it again when the tour looks different.
//   plans:   a drawn plan of each floor (tours/plans/*.svg), 5:4, on white, or an older drawing with
//            white lines (drawing: true), which needs a dark background
// Tours that people upload have none of these: pages then show the listing's own photo.
const PREVIEWS = {
  "/tours/house-two-storey.glb": "house-two-storey",
  "/tours/apartment.glb": "apartment",
  "/tours/room.glb": "room",
  "/tours/office.glb": "office",
  "/tours/townhouse.glb": "townhouse",
  "/tours/house.glb": "house",
  "/tours/aawas-eco-house.glb": "aawas-eco-house",
  "/tours/aawas-nepali-house.glb": "aawas-nepali-house",
  "/tours/aawas-farm-house.glb": "aawas-farm-house",
  "/tours/aawas-office-building.glb": "aawas-office-building",
  "/tours/aawas-sarangkot-cottage.glb": "aawas-sarangkot-cottage",
  "/tours/aawas-studio-flat.glb": "aawas-studio-flat",
  "/tours/newari-brick-house/tour.json": "newari-brick-house",
  "/tours/modern-nepali-house/tour.json": "modern-nepali-house",
};

const FLOORS = ["Ground floor", "First floor", "Second floor"];
// floors: how many there are, counted from the ground, or their names. The one floor of a building is
// called by its number: floorPlans("aawas-office-building", ["Level 3"])
const floorPlans = (name, floors) =>
  (Array.isArray(floors) ? floors : FLOORS.slice(0, floors)).map((label, i) => ({
    label,
    src: `/tours/plans/${name}-${i}.svg`,
  }));

const PLANS = {
  "/tours/aawas-eco-house.glb": floorPlans("aawas-eco-house", 2),
  "/tours/aawas-nepali-house.glb": floorPlans("aawas-nepali-house", 3),
  "/tours/aawas-farm-house.glb": floorPlans("aawas-farm-house", 2),
  "/tours/aawas-office-building.glb": floorPlans("aawas-office-building", ["Level 3"]),
  "/tours/aawas-sarangkot-cottage.glb": floorPlans("aawas-sarangkot-cottage", 2),
  "/tours/aawas-studio-flat.glb": floorPlans("aawas-studio-flat", ["Floor plan"]),
  "/tours/modern-nepali-house/tour.json": [
    { label: "Ground floor", src: "/tours/modern-nepali-house/plan.svg", drawing: true },
  ],
};

// <img {...tourPreview(listing.tourUrl)} sizes="100vw" />   null when there is no picture
export function tourPreview(tourUrl) {
  const name = PREVIEWS[tourUrl];
  if (!name) return null;
  const file = (width) => `/tours/previews/${name}-${width}.webp`;
  return { src: file(800), srcSet: `${file(800)} 800w, ${file(1600)} 1600w` };
}

export const tourPlans = (tourUrl) => PLANS[tourUrl] ?? [];
