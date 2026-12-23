// How to move around in the 3D tour. Open at first, closes with the first drag, "Help" opens it again.
// <TourHelp touch={touchScreen} keys={[["P", "Walk around inside"]]} onClose={...} />
import Icon from "../../components/Icon.jsx";

const MOUSE = [
  ["Drag", "Turn the view"],
  ["Right-drag", "Move sideways"],
  ["Scroll", "Zoom in and out"],
];
const TOUCH = [
  ["One finger", "Turn the view"],
  ["Two fingers", "Move and zoom"],
];

export default function TourHelp({ touch, keys, onClose }) {
  const rows = touch ? TOUCH : [...MOUSE, ...keys];
  return (
    <section
      aria-label="How to look around"
      className="tour-panel absolute top-16 left-edge-2 z-20 w-72 animate-fade-in pb-4 pl-4 sm:top-20 sm:left-edge-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">How to look around</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the help"
          className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:text-text"
        >
          <Icon name="x" />
        </button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 pr-4 text-sm">
        {rows.map(([control, effect]) => (
          <div key={control} className="contents">
            <dt>
              <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-control px-2 font-sans text-xs font-medium">
                {control}
              </kbd>
            </dt>
            <dd>{effect}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
