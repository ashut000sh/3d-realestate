// A message inside a page or form: something failed, worked or is worth knowing.
// <Notice tone="danger">Wrong email or password.</Notice>
// <Notice tone="info" title="Waiting for your scan">Our team will contact you.</Notice>
// Tones: info | success | warning | danger. A problem with one field belongs under that field (Input).
import Icon from "./Icon.jsx";

const TONES = {
  info: { box: "border-info/30 bg-info-soft", icon: "info", color: "text-info" },
  success: { box: "border-success/30 bg-success-soft", icon: "check", color: "text-success" },
  warning: { box: "border-warning/30 bg-warning-soft", icon: "alert", color: "text-warning" },
  danger: { box: "border-danger/30 bg-danger-soft", icon: "alert", color: "text-danger" },
};

export default function Notice({ tone = "info", title, action, className = "", children }) {
  const { box, icon, color } = TONES[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border px-4 py-3 ${box} ${className}`}
    >
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
        <Icon name={icon} className={`mt-0.5 h-5 w-5 ${color}`} />
        <div className="min-w-0">
          {title && <p className="font-semibold">{title}</p>}
          {children && <div className="text-text">{children}</div>}
        </div>
      </div>
      {action}
    </div>
  );
}
