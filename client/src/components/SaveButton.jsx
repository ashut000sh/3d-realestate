// Heart button that saves a listing. Works on top of a card (it doesn't open the listing).
// <SaveButton listingId={7} />                     heart in a white circle, for photos
// <SaveButton listingId={7} variant="plain" />     only the heart, beside a title
// <SaveButton listingId={7} variant="labelled" />  "Save" / "Saved" button
// <SaveButton listingId={7} variant="words" />     the same without an edge, for the listing page's row (on phones only the heart)
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../constants/routes.js";
import { useSaved } from "../hooks/useSaved.js";
import { buttonClass } from "./Button.jsx";
import Icon from "./Icon.jsx";

export default function SaveButton({ listingId, variant = "icon", className = "" }) {
  const { isSaved, toggle } = useSaved();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [pressed, setPressed] = useState(false); // the heart jumps once, only after a press
  const saved = isSaved(listingId);

  async function handleClick(event) {
    event.preventDefault(); // above a card's link: don't open the listing
    event.stopPropagation();
    setPressed(true);
    const result = await toggle(listingId);
    if (result.needsLogin) {
      navigate(ROUTES.LOGIN, { state: { from: location.pathname + location.search } });
    } else {
      setError(result.ok ? "" : result.error);
    }
  }

  const label = saved ? "Remove from saved homes" : "Save this home";
  const heart = (
    <Icon
      name="heart"
      className={`h-5 w-5 ${saved ? `fill-current text-brick ${pressed ? "animate-pop" : ""}` : ""}`}
    />
  );

  if (variant === "words") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={saved}
        title={error || label}
        className={buttonClass({
          variant: "ghost",
          size: "sm",
          className: `px-3 ${saved ? "text-primary" : ""} ${className}`,
        })}
      >
        {heart}
        <span className="max-sm:sr-only">{saved ? "Saved" : "Save"}</span>
      </button>
    );
  }

  if (variant === "labelled") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={saved}
        title={error || label}
        className={`inline-flex h-12 items-center justify-center gap-2 rounded-md border px-5 font-semibold transition ${
          saved
            ? "border-brick/40 bg-brick-soft text-text"
            : "border-control/60 bg-surface text-text hover:border-text"
        } ${className}`}
      >
        {heart}
        {saved ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={label}
      title={error || label}
      className={`group/save flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:text-brick ${className}`}
    >
      {variant === "plain" ? (
        heart
      ) : (
        // Looks 38px, but the whole 44px button takes the tap
        <span className="flex h-9.5 w-9.5 items-center justify-center rounded-full bg-surface text-text shadow-soft transition group-hover/save:text-brick motion-safe:group-hover/save:scale-110">
          {heart}
        </span>
      )}
    </button>
  );
}
