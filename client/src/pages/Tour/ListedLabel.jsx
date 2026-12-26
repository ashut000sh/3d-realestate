// The label of the floor a listing is about: a thin line from the floor to a panel with a big button.
// The viewer moves it along with the building (TourViewer.setListedLabel).
// <ListedLabel title="This office" text="Level 3 of 5 · 2,500 sq ft" viewer={viewerRef} shown onOpen={...} />
import { useEffect, useRef } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";

export default function ListedLabel({ title, text, viewer, shown, onOpen }) {
  const root = useRef(null);
  const panel = useRef(null);
  const line = useRef(null);
  const dot = useRef(null);

  useEffect(() => {
    const { current: view } = viewer;
    view?.setListedLabel({
      root: root.current,
      panel: panel.current,
      line: line.current,
      dot: dot.current,
    });
    return () => view?.setListedLabel(null);
  }, [viewer]);

  return (
    <div ref={root} className="tour-listed" data-shown={shown || undefined} inert={!shown}>
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
        <line ref={line} className="stroke-brass" strokeWidth="1.5" />
        <circle ref={dot} r="4" className="fill-brass" />
      </svg>
      <section ref={panel} aria-label={title} className="tour-listed-panel tour-panel">
        <p className="min-w-0">
          <strong className="block text-base font-semibold">{title}</strong>
          <span className="block text-sm text-muted">{text}</span>
        </p>
        <Button variant="sun" onClick={onOpen} className="h-12! shrink-0 px-5!">
          <Icon name="eye" />
          See inside
        </Button>
      </section>
    </div>
  );
}
