// Small label for a state. The words carry the meaning, the coloured point only helps.
// <Badge tone="success">Confirmed</Badge>
// Tones: neutral | primary | info | success (done) | warning (someone must act) | danger (failed, refused)
const TONES = {
  neutral: { box: "bg-subtle text-text", point: "bg-control" },
  primary: { box: "bg-primary-soft text-primary" },
  info: { box: "bg-info-soft text-info", point: "bg-info" },
  success: { box: "bg-success-soft text-success", point: "bg-success" },
  warning: { box: "bg-warning-soft text-warning", point: "bg-warning" },
  danger: { box: "bg-danger-soft text-danger", point: "bg-danger" },
};

export default function Badge({ tone = "neutral", className = "", children }) {
  const { box, point } = TONES[tone];
  return (
    <span
      className={`inline-flex h-7 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium whitespace-nowrap ${box} ${className}`}
    >
      {point && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${point}`} />}
      {children}
    </span>
  );
}
