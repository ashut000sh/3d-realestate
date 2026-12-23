// Small label for a state. The words carry the meaning, the coloured point only helps.
// <Badge tone="success">Confirmed</Badge>
// Tones: neutral | primary | info | success (done) | warning (someone must act) | danger (failed, refused)
// Only warning and danger are filled, so that they are found first in a long list.
const QUIET = "border-border bg-surface text-text";
const TONES = {
  neutral: { box: QUIET, point: "bg-control" },
  primary: { box: "border-border bg-surface text-primary" },
  info: { box: QUIET, point: "bg-info" },
  success: { box: QUIET, point: "bg-success" },
  warning: { box: "border-warning/30 bg-warning-soft text-warning", point: "bg-warning" },
  danger: { box: "border-danger/30 bg-danger-soft text-danger", point: "bg-danger" },
};

export default function Badge({ tone = "neutral", className = "", children }) {
  const { box, point } = TONES[tone];
  return (
    <span
      className={`inline-flex h-7 shrink-0 items-center gap-2 rounded-sm border px-2.5 text-sm font-medium whitespace-nowrap ${box} ${className}`}
    >
      {point && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${point}`} />}
      {children}
    </span>
  );
}
