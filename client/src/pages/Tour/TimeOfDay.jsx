// The four times of day of a 3D tour, above the toolbar, and what the visitor should know about them.
// <TimeOfDay time="evening" onTime={...} light={{ fixed, loading }} directionSet onTurn={...} />
//   light: from TourViewer's onLight. directionSet: the seller said which way the house stands.
//   pictures: the visitor is in the 360° pictures, whose light was set when they were made
//   onTurn: only for the seller of this home, opens the compass (HouseDirection.jsx)
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { TIMES } from "./timeOfDay.js";
import { TourChoices } from "./TourToolbar.jsx";

const ICON = { morning: "sunrise", day: "sun", evening: "sunset", night: "moon" };

export default function TimeOfDay({ time, onTime, light, directionSet, pictures, onTurn }) {
  const chosen = TIMES.find((item) => item.key === time).label.toLowerCase();
  return (
    <div className="border-b border-border sm:min-w-108">
      <TourChoices
        even
        label="Time of day"
        items={TIMES.map(({ key, label }) => ({
          key,
          label,
          icon: ICON[key],
          active: key === time,
          onClick: () => onTime(key),
        }))}
      />
      {/* w-0 min-w-full: the text takes the width of the bar and never makes it wider */}
      <div className="w-0 min-w-full px-4 py-3 text-sm text-muted">
        {light.loading !== null && !pictures && (
          <p role="status" className="font-medium text-text">
            Loading the {chosen} light, {light.loading}%
          </p>
        )}
        {pictures ? (
          <p>Simulation. Nearby buildings and trees may change the real light.</p>
        ) : light.fixed ? (
          <p>This scan has fixed lighting. Sun and shadows are not simulated.</p>
        ) : (
          <>
            <p>Simulation. Nearby buildings and trees may change the real light.</p>
            {!directionSet && <p>Direction not set, sunlight is approximate.</p>}
            {onTurn && (
              <Button variant="secondary" size="sm" className="mt-3" onClick={onTurn}>
                <Icon name="compass" className="h-5 w-5" />
                {directionSet ? "Change the direction" : "Set the direction"}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
