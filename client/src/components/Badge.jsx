// Small label for a state. The words carry the meaning, the colour only helps.
// <Badge tone="success">Confirmed</Badge>
// Tones: neutral | primary | info | success (done) | warning (someone must act) | danger (failed, refused)
const TONES = {
  neutral: "bg-subtle text-text",
  primary: "bg-primary-soft text-primary",
  info: "bg-info-soft text-info",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

export default function Badge({ tone = "neutral", className = "", children }) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-semibold whitespace-nowrap ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
