// Extra files that some sample tours in client/public/tours come with (docs/3D-PIPELINE.md),
// keyed by the listing's tourUrl. Uploaded tours have none of these.
//   detailed: a full-detail copy of the model for computers (the Tour screen picks it)
//   lit, litDetailed: the same model without painted light, for the time of day (Tour screen)
//   video:    a pre-rendered walkthrough video (MP4) and its poster picture (the Listing screen)
//   peek:     a 360° picture of one room for the listing cards (components/RoomPeek.jsx)
const SAMPLE_TOUR_EXTRAS = {
  "/tours/aawas-scan-style-house.glb": {
    detailed: "/tours/aawas-scan-style-house-hd.glb",
    video: "/tours/aawas-scan-style-house-walkthrough.mp4",
    videoPoster: "/tours/aawas-scan-style-house-walkthrough.jpg",
    peek: { room: "Living room", pictures: ["/tours/peek/aawas-scan-style-house.webp"], yaw: 0.5 },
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
};

export function sampleTourExtras(tourUrl) {
  return SAMPLE_TOUR_EXTRAS[tourUrl] ?? {};
}
