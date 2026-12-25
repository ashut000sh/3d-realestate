// One choice out of two to four short ones, side by side. Takes effect at once.
// <Segmented label="View" value={view} onChange={setView}
//            options={[{ value: "list", label: "List", icon: "grid" }, { value: "map", label: "Map" }]} />
// For switching between different content use Tabs. For a long list of choices use Select.
import Icon from "./Icon.jsx";

export default function Segmented({
  label,
  value,
  onChange,
  options,
  size = "md",
  className = "",
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex shrink-0 gap-1 rounded-md bg-track p-1 ${className}`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex flex-1 items-center justify-center gap-2 rounded-sm font-medium whitespace-nowrap transition focus-visible:-outline-offset-2 ${
            size === "sm" ? "h-10 px-3 text-sm pointer-coarse:h-11" : "h-11 px-5"
          } ${
            value === option.value
              ? "bg-chosen text-ink shadow-soft"
              : "text-muted hover:bg-surface/60 hover:text-text"
          }`}
        >
          {option.icon && <Icon name={option.icon} className="h-5 w-5" />}
          {option.label}
        </button>
      ))}
    </div>
  );
}
