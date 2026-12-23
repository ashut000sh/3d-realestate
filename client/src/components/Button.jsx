// Shared button. Use this instead of styling <button> on every page.
// <Button>Save</Button>   <Button variant="secondary">Cancel</Button>
// <Button to="/search">Link that looks like a button</Button>   <Button loading>Saving</Button>
// Variants: primary | secondary | ghost (text only) | danger
// Sizes: sm | md (default) | lg. On phones and tablets even "sm" is 44px high, enough for a finger.
// One primary button per view. What stands beside it is secondary or ghost.
import { Link } from "react-router-dom";

const VARIANTS = {
  primary: "bg-primary text-white hover:bg-primary-dark",
  secondary: "border border-control bg-surface text-text hover:bg-subtle",
  ghost: "text-text hover:bg-subtle",
  danger: "bg-danger text-white hover:bg-danger-dark",
};

const SIZES = {
  sm: "h-9 px-3 text-sm max-lg:h-11",
  md: "h-11 px-4 text-base",
  lg: "h-12 px-6 text-base",
};

export function buttonClass({ variant = "primary", size = "md", className = "" } = {}) {
  return `inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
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
  const content = (
    <>
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </>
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
