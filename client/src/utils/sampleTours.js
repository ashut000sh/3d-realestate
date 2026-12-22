// Extra files that some sample tours in client/public/tours come with (docs/3D-PIPELINE.md),
// keyed by the listing's tourUrl. Uploaded tours have none of these.
//   detailed: a full-detail copy of the model for computers (the Tour screen picks it)
//   video:    a pre-rendered walkthrough video (MP4) and its poster picture (the Listing screen)
const SAMPLE_TOUR_EXTRAS = {
  "/tours/aawas-scan-style-house.glb": {
    detailed: "/tours/aawas-scan-style-house-hd.glb",
    video: "/tours/aawas-scan-style-house-walkthrough.mp4",
    videoPoster: "/tours/aawas-scan-style-house-walkthrough.jpg",
  },
  "/tours/aawas-eco-villa.glb": { detailed: "/tours/aawas-eco-villa-hd.glb" },
};

export function sampleTourExtras(tourUrl) {
  return SAMPLE_TOUR_EXTRAS[tourUrl] ?? {};
}
