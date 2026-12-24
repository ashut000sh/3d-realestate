// Heart button that saves a listing. Works on top of a card (it doesn't open the listing).
// <SaveButton listingId={7} />                     heart in a white square, for photos
// <SaveButton listingId={7} variant="plain" />     only the heart, beside a title (ListingCard)
// <SaveButton listingId={7} variant="labelled" />  "Save" / "Saved" button
// <SaveButton listingId={7} variant="words" />     the same without an edge, for the listing page's row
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
  const saved = isSaved(listingId);

  async function handleClick(event) {
    event.preventDefault(); // above a card's link: don't open the listing
    event.stopPropagation();
    const result = await toggle(listingId);
    if (result.needsLogin) {
      navigate(ROUTES.LOGIN, { state: { from: location.pathname + location.search } });
    } else {
      setError(result.ok ? "" : result.error);
    }
  }

  const label = saved ? "Remove from saved homes" : "Save this home";
  const heart = (
    <Icon name="heart" className={`h-5 w-5 ${saved ? "fill-current text-primary" : ""}`} />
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
        {saved ? "Saved" : "Save"}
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
        className={`inline-flex h-12 items-center justify-center gap-2 rounded-md border px-5 font-medium transition-colors ${
          saved
            ? "border-primary bg-primary-soft text-primary"
            : "border-control bg-surface text-text hover:border-text"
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
      className={`group/save flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:text-primary ${className}`}
    >
      {variant === "plain" ? (
        heart
      ) : (
        // Looks 36px, but the whole 44px button takes the tap
        <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface text-text transition-colors group-hover/save:text-primary">
          {heart}
        </span>
      )}
    </button>
  );
}
