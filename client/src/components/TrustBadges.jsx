// Trust badges: what Aawas has checked about a listing or a person.
//   <VerifiedBadge kind="tour" />     our team scanned the property (a published scan)
//   <VerifiedBadge kind="seller" />   an admin checked the seller's documents in person
//   <VerifiedBadge kind="email" />    the person confirmed their email with a code
// tipSide: "bottom" (default) or "top". tipAlign: "start" (the explanation grows to the right,
// default) or "end" (grows left; near a right edge).
// The explanation opens on hover, keyboard focus and tap (title alone doesn't work on phones).
import { useId, useState } from "react";
import Icon from "./Icon.jsx";

const BADGES = {
  tour: {
    icon: "scan",
    label: "Verified tour",
    tip: "Our team scanned this property in person. The 3D tour shows the actual home.",
    tone: "bg-primary-soft text-primary",
  },
  seller: {
    icon: "shieldCheck",
    label: "Verified seller",
    tip: "Our team checked this seller's documents (lalpurja or citizenship) in person.",
    tone: "bg-success-soft text-success",
  },
  email: {
    icon: "mailCheck",
    label: "Email verified",
    tip: "This person confirmed their email address with a one-time code.",
    tone: "bg-info-soft text-info",
  },
};

export function VerifiedBadge({ kind, tipSide = "bottom", tipAlign = "start", className = "" }) {
  const [open, setOpen] = useState(false);
  const tipId = useId();
  const badge = BADGES[kind];
  if (!badge) return null;
  return (
    <span className={`relative inline-flex ${className}`}>
      <button
        type="button"
        aria-describedby={tipId}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        onClick={() => setOpen(true)}
        // Looks 28px high; the invisible edge (before) makes it 44px for a finger
        className="relative inline-flex h-7 cursor-help items-center gap-1.5 rounded-sm border border-border bg-surface px-2 text-sm font-medium whitespace-nowrap transition-colors before:absolute before:inset-x-0 before:-inset-y-2.5 hover:border-control"
      >
        <Icon name={badge.icon} className="h-4 w-4" />
        {badge.label}
      </button>
      {/* Always in the page for screen readers; only shown (and only takes space) when open */}
      <span
        id={tipId}
        role="tooltip"
        className={
          open
            ? `absolute z-40 w-60 animate-fade-in rounded-md bg-void px-4 py-3 text-left text-sm text-white shadow-lift ${
                tipSide === "top" ? "bottom-full mb-2" : "top-full mt-2"
              } ${tipAlign === "end" ? "right-0" : "left-0"}`
            : "sr-only"
        }
      >
        {badge.tip}
      </span>
    </span>
  );
}
