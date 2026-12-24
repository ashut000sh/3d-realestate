// Extra files that some sample tours in client/public/tours come with (docs/3D-PIPELINE.md),
// keyed by the listing's tourUrl. Uploaded tours have none of these.
//   detailed: a full-detail copy of the model for computers (the Tour screen picks it)
//   lit, litDetailed: the same model without painted light, for the time of day (Tour screen)
//   video:    a pre-rendered walkthrough video (MP4) and its poster picture (the Listing screen)
const SAMPLE_TOUR_EXTRAS = {
  "/tours/aawas-scan-style-house.glb": {
    detailed: "/tours/aawas-scan-style-house-hd.glb",
    video: "/tours/aawas-scan-style-house-walkthrough.mp4",
    videoPoster: "/tours/aawas-scan-style-house-walkthrough.jpg",
  },
  "/tours/aawas-nepali-house.glb": {
    detailed: "/tours/aawas-nepali-house-hd.glb",
    lit: "/tours/aawas-nepali-house-lit.glb",
    litDetailed: "/tours/aawas-nepali-house-lit-hd.glb",
    video: "/tours/aawas-nepali-house-walkthrough.mp4",
    videoPoster: "/tours/aawas-nepali-house-walkthrough.jpg",
  },
  "/tours/aawas-farm-house.glb": {
    detailed: "/tours/aawas-farm-house-hd.glb",
    lit: "/tours/aawas-farm-house-lit.glb",
    litDetailed: "/tours/aawas-farm-house-lit-hd.glb",
  },
};

export function sampleTourExtras(tourUrl) {
  return SAMPLE_TOUR_EXTRAS[tourUrl] ?? {};
}
