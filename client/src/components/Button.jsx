// Shared button. Use this instead of styling <button> on every page.
// <Button>Save</Button>   <Button variant="secondary">Cancel</Button>
// <Button to="/search">Link that looks like a button</Button>   <Button loading>Saving</Button>
// Variants: primary | secondary | danger, and words without a frame: ghost | link (green) | quiet (grey)
//           sun (marigold): the one most important button of a page, also on dark ground | light: beside it there
// Sizes: sm (40px) | md (48px, default) | lg (56px). On phones and touch screens even "sm" is 44px high.
// One primary button per view. What stands beside it is secondary or ghost.
// loading: the button keeps its width and its words, a ring turns in the middle.
import { Link } from "react-router-dom";

const VARIANTS = {
  primary: "bg-primary text-on-ink hover:bg-primary-dark active:bg-ink",
  secondary:
    "border border-control/60 bg-surface text-text hover:border-text hover:shadow-soft active:bg-subtle",
  ghost: "text-text hover:bg-subtle active:bg-border",
  link: "text-primary hover:bg-primary-soft active:bg-primary-soft",
  quiet: "text-muted hover:bg-subtle hover:text-text active:bg-border",
  danger: "bg-danger text-on-ink hover:bg-danger-dark",
  light: "border border-white/30 bg-white/10 text-white hover:border-white/60 hover:bg-white/20",
  sun: "bg-sun text-void hover:bg-void hover:text-white in-[.room]:hover:bg-white in-[.room]:hover:text-void in-[.bg-void]:hover:bg-white in-[.bg-void]:hover:text-void",
};

const SIZES = {
  sm: "h-10 px-4 text-sm max-lg:h-11 pointer-coarse:h-11",
  md: "h-12 px-6 text-base",
  lg: "h-14 px-8 text-base",
};

// Not usable now: a hairline and grey words, whatever the variant. A loading button keeps its colour.
const OFF =
  "disabled:pointer-events-none disabled:shadow-none disabled:not-aria-busy:border disabled:not-aria-busy:border-border disabled:not-aria-busy:bg-transparent disabled:not-aria-busy:text-control";

export function buttonClass({ variant = "primary", size = "md", className = "" } = {}) {
  return `inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition motion-safe:active:scale-[0.98] ${OFF} ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  loading = false,
  to,
  children,
  disabled,
  ...props
}) {
  const classes = buttonClass({ variant, size, className });
  const content = loading ? (
    <span className="relative inline-flex items-center justify-center">
      <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
      <span
        aria-hidden="true"
        className="absolute h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
    </span>
  ) : (
    children
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {content}
    </button>
  );
}
