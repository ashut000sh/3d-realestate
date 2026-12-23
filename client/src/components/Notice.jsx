// A message inside a page or form: something failed, worked or is worth knowing.
// <Notice tone="danger">Wrong email or password.</Notice>
// <Notice tone="info" title="Waiting for your scan">Our team will contact you.</Notice>
// Tones: info | success | warning | danger. A problem with one field belongs under that field (Input).
// As with the badges, only warning and danger are tinted.
import Icon from "./Icon.jsx";

const TONES = {
  info: { box: "border-border bg-surface", icon: "info", color: "text-info" },
  success: { box: "border-border bg-surface", icon: "check", color: "text-success" },
  warning: { box: "border-warning/30 bg-warning-soft", icon: "alert", color: "text-warning" },
  danger: { box: "border-danger/30 bg-danger-soft", icon: "alert", color: "text-danger" },
};

export default function Notice({ tone = "info", title, action, className = "", children }) {
  const { box, icon, color } = TONES[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border p-4 ${box} ${className}`}
    >
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
        <Icon name={icon} className={`mt-0.5 h-5 w-5 ${color}`} />
        <div className="min-w-0">
          {title && <p className="font-medium">{title}</p>}
          {children && <div className="text-text">{children}</div>}
        </div>
      </div>
      {/* Phones: always on its own line, below the words and not below the icon */}
      {action && <div className="max-sm:basis-full max-sm:pl-8">{action}</div>}
    </div>
  );
}
