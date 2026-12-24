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
      className={`flex shrink-0 overflow-hidden rounded-md border border-control bg-surface ${className}`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex flex-1 items-center justify-center gap-2 border-l border-control font-medium whitespace-nowrap transition-colors -outline-offset-2 first:border-l-0 ${
            size === "sm" ? "h-9.5 px-4 text-sm max-lg:h-11" : "h-11.5 px-5"
          } ${
            value === option.value ? "bg-primary-soft text-primary" : "text-text hover:bg-subtle"
          }`}
        >
          {option.icon && <Icon name={option.icon} className="h-5 w-5" />}
          {option.label}
        </button>
      ))}
    </div>
  );
}
