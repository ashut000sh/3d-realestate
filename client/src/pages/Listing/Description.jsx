// What the seller wrote about the home, as short points (utils/textPoints.js): easier to read than one
// block. A long text is folded on phones and tablets, so that the seller and the amenities below
// it are not far away. Computers show all of it.
// <Description text={listing.description} />
import { useId, useState } from "react";
import Icon from "../../components/Icon.jsx";
import { textPoints } from "../../utils/textPoints.js";

const FIRST = 4; // points on phones, before "Read the whole description"

export default function Description({ text }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const points = textPoints(text);
  if (points.length === 0) {
    return <p className="mt-4 text-muted">The seller has not written a description yet.</p>;
  }
  const folds = points.length > FIRST + 1;
  return (
    <>
      <ul id={id} className="mt-6 grid max-w-[46rem] gap-4 text-reading">
        {points.map((point, i) => (
          <li
            key={i}
            className={`flex gap-3 sm:gap-4 ${folds && !open && i >= FIRST ? "max-lg:hidden" : ""}`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-subtle text-primary">
              <Icon name="chevronRight" className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              {point.lead && <strong className="font-semibold">{point.lead}: </strong>}
              {point.text}
            </span>
          </li>
        ))}
      </ul>
      {folds && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={id}
          className="link mt-3 inline-flex h-11 items-center gap-1 rounded-md lg:hidden"
        >
          {open ? "Show less" : "Read the whole description"}
          <Icon
            name="chevronDown"
            className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      )}
    </>
  );
}
