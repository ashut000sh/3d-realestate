// What the seller wrote about the home. A long text is folded on phones and tablets, so that the
// seller and the facts below it are not far away. Computers show all of it.
// <Description text={listing.description} />
import { useId, useState } from "react";
import Icon from "../../components/Icon.jsx";

const LONG = 420; // letters: about nine lines on a phone

export default function Description({ text }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  if (!text) {
    return <p className="mt-4 text-muted">The seller has not written a description yet.</p>;
  }
  const folds = text.length > LONG;
  return (
    <>
      <p
        id={id}
        className={`mt-4 max-w-[44rem] text-reading whitespace-pre-line ${
          folds && !open ? "max-lg:line-clamp-7" : ""
        }`}
      >
        {text}
      </p>
      {folds && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={id}
          className="link mt-2 inline-flex h-11 items-center gap-1 rounded-md lg:hidden"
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
