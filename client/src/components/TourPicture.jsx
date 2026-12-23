// A picture of a 3D tour, for places that explain what a tour is (home page, welcome page).
// It is a photo of the screen: take it again when the tour's buttons change.
// <TourPicture />    TOUR_PICTURE_TITLE: the title of the home it shows
export const TOUR_PICTURE_TITLE = "Modern eco house in Jhamsikhel";

export default function TourPicture(props) {
  return (
    <img
      src="/home/scan-house-tour.jpg"
      alt="3D tour of a two-storey house with solar panels, seen from above"
      width="1920"
      height="1290"
      className="w-full rounded-card border border-border"
      {...props}
    />
  );
}
