// Round avatar with the person's initials, always in the same colour for the same name.
// <Avatar name="Ram Thapa" size="md" />
const SIZES = {
  xs: "h-7 w-7 text-xs",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

const COLORS = [
  "bg-ink-soft text-white ring-1 ring-white/25 ring-inset",
  "bg-brick text-on-ink",
  "bg-dusk text-on-ink",
  "bg-brass text-void",
  "bg-success text-on-ink",
];
const colorOf = (name) => COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5];

export default function Avatar({ name = "", size = "md", className = "" }) {
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "?";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${colorOf(name)} ${SIZES[size]} ${className}`}
    >
      {initials}
    </span>
  );
}
