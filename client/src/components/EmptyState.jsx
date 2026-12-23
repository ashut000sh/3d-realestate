// What to show instead of a list or a page: nothing here yet, or it could not be loaded.
// <EmptyState icon="search" title="No homes match" text="Try fewer filters." action={<Button>..</Button>} />
// <ErrorState title="Listings could not be loaded" text={error} onRetry={reload} />
// plain: without a frame, for use inside a card.
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";

export default function EmptyState({
  icon = "info",
  title,
  text,
  action,
  tone = "neutral",
  plain = false,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center px-4 text-center ${
        plain ? "py-12" : "rounded-card border border-border bg-surface py-14 sm:py-16"
      } ${className}`}
    >
      <Icon
        name={icon}
        className={`h-10 w-10 ${tone === "danger" ? "text-danger" : "text-muted"}`}
      />
      {title && <h2 className="mt-6 text-xl font-semibold tracking-tight text-balance">{title}</h2>}
      {text && <p className="mt-2 max-w-md text-balance text-muted">{text}</p>}
      {action && <div className="mt-8 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "This could not be loaded",
  text,
  onRetry,
  action,
  ...props
}) {
  return (
    <div role="alert">
      <EmptyState
        icon="alert"
        tone="danger"
        title={title}
        text={text}
        action={
          (onRetry || action) && (
            <>
              {onRetry && <Button onClick={onRetry}>Try again</Button>}
              {action}
            </>
          )
        }
        {...props}
      />
    </div>
  );
}
