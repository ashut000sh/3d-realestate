// What to show instead of a list or a page: nothing here yet, or it could not be loaded.
// <EmptyState icon="search" title="No homes match" text="Try fewer filters." action={<Button>..</Button>} />
// <ErrorState title="Listings could not be loaded" text={error} onRetry={reload} />
// Open and at the left like the page around it. plain: in the middle, inside a frame or a column.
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
      className={`flex flex-col ${
        plain ? "items-center px-4 py-12 text-center" : "items-start pt-6 pb-10 sm:pt-8 sm:pb-14"
      } ${className}`}
    >
      <Icon
        name={icon}
        className={`h-9 w-9 ${tone === "danger" ? "text-danger" : "text-primary"}`}
      />
      {title && (
        <h2
          className={`mt-6 font-semibold tracking-tight text-balance ${plain ? "text-xl" : "text-2xl"}`}
        >
          {title}
        </h2>
      )}
      {text && <p className="mt-2 max-w-md text-muted">{text}</p>}
      {action && (
        <div className={`mt-8 flex flex-wrap gap-2 ${plain ? "justify-center" : ""}`}>{action}</div>
      )}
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
