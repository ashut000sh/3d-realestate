// Extra files that some sample tours in client/public/tours come with (docs/3D-PIPELINE.md),
// keyed by the listing's tourUrl. Uploaded tours have none of these.
//   detailed: a full-detail copy of the model for computers (the Tour screen picks it)
//   lit, litDetailed: the same model without painted light, for the time of day (Tour screen)
//   video:    a pre-rendered walkthrough video (MP4) and its poster picture (the Listing screen)
//   start:    "360" = the tour opens with its 360° pictures instead of the model (Tour screen)
//   peek:     a 360° picture of one room for the listing cards (components/RoomPeek.jsx)
const SAMPLE_TOUR_EXTRAS = {
  "/tours/aawas-eco-house.glb": {
    detailed: "/tours/aawas-eco-house-hd.glb",
    lit: "/tours/aawas-eco-house-lit.glb",
    litDetailed: "/tours/aawas-eco-house-lit-hd.glb",
    start: "360",
    peek: {
      room: "Living room",
      pictures: ["morning", "day", "evening", "night"].map(
        (time) => `/tours/peek/aawas-eco-house-${time}.webp`,
      ),
      yaw: -1.7,
    },
  },
  "/tours/aawas-nepali-house.glb": {
    detailed: "/tours/aawas-nepali-house-hd.glb",
    lit: "/tours/aawas-nepali-house-lit.glb",
    litDetailed: "/tours/aawas-nepali-house-lit-hd.glb",
    video: "/tours/aawas-nepali-house-walkthrough.mp4",
    videoPoster: "/tours/aawas-nepali-house-walkthrough.jpg",
    // The room of the home page (LookInside.jsx), at four times of day
    peek: {
      room: "Living room",
      pictures: [0, 1, 2, 3].map((i) => `/home/look-${i}.webp`),
      yaw: 0.9,
    },
  },
  "/tours/aawas-office-building.glb": {
    detailed: "/tours/aawas-office-building-hd.glb",
    lit: "/tours/aawas-office-building-lit.glb",
    litDetailed: "/tours/aawas-office-building-lit-hd.glb",
    peek: {
      room: "Open office",
      pictures: ["morning", "day", "evening", "night"].map(
        (time) => `/tours/peek/aawas-office-building-${time}.webp`,
      ),
      yaw: 0.4,
    },
  },
  "/tours/aawas-farm-house.glb": {
    detailed: "/tours/aawas-farm-house-hd.glb",
    lit: "/tours/aawas-farm-house-lit.glb",
    litDetailed: "/tours/aawas-farm-house-lit-hd.glb",
    peek: {
      room: "Living hall",
      pictures: ["morning", "day", "evening", "night"].map(
        (time) => `/tours/peek/aawas-farm-house-${time}.webp`,
      ),
      yaw: 0.35,
    },
  },
  "/tours/aawas-sarangkot-cottage.glb": {
    detailed: "/tours/aawas-sarangkot-cottage-hd.glb",
    lit: "/tours/aawas-sarangkot-cottage-lit.glb",
    litDetailed: "/tours/aawas-sarangkot-cottage-lit-hd.glb",
    peek: {
      room: "Living room",
      pictures: ["morning", "day", "evening", "night"].map(
        (time) => `/tours/peek/aawas-sarangkot-cottage-${time}.webp`,
      ),
      yaw: 0.9,
    },
  },
  "/tours/aawas-studio-flat.glb": {
    detailed: "/tours/aawas-studio-flat-hd.glb",
    lit: "/tours/aawas-studio-flat-lit.glb",
    litDetailed: "/tours/aawas-studio-flat-lit-hd.glb",
    peek: {
      room: "Living and sleeping",
      pictures: ["morning", "day", "evening", "night"].map(
        (time) => `/tours/peek/aawas-studio-flat-${time}.webp`,
      ),
      yaw: 0.3,
    },
  },
};

export function sampleTourExtras(tourUrl) {
  return SAMPLE_TOUR_EXTRAS[tourUrl] ?? {};
}
