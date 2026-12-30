// What to show instead of a list or a page: nothing here yet, or it could not be loaded.
// <EmptyState icon="search" title="No homes match" text="Try fewer filters." action={<Button>..</Button>} />
// <ErrorState title="Listings could not be loaded" text={error} onRetry={reload} />
// On its own white card. plain: only the words, inside a frame or a column that is already there.
import { useEffect, useEffectEvent, useState } from "react";
import { isBack, isUnreachable } from "../services/api.js";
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
      className={`relative isolate flex flex-col items-center px-5 text-center ${
        plain
          ? "py-12"
          : "overflow-hidden rounded-hero bg-surface py-14 shadow-soft ring-1 ring-ink/5 sm:py-20"
      } ${className}`}
    >
      <span
        className={`flex h-16 w-16 items-center justify-center rounded-card ${
          tone === "danger" ? "bg-danger-soft text-danger" : "bg-primary text-on-ink"
        }`}
      >
        <Icon name={icon} className="h-7 w-7" />
      </span>
      {title && (
        <h2
          className={`mt-6 font-semibold tracking-tight text-balance ${plain ? "text-xl" : "text-2xl"}`}
        >
          {title}
        </h2>
      )}
      {text && <p className="mt-2 max-w-md text-muted">{text}</p>}
      {action && <div className="mt-7 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

const ASK_AGAIN_MS = 4000;

// While Aawas cannot be reached: ask quietly now and then, and load the page once it answers.
// Nothing moves on the screen in between.
function useComeBack(onBack) {
  const [waiting] = useState(() => Boolean(onBack) && isUnreachable());
  const back = useEffectEvent(() => onBack?.());
  useEffect(() => {
    if (!waiting) return undefined;
    let gone = false;
    let timer;
    const look = async () => {
      clearTimeout(timer);
      const there = !document.hidden && (await isBack());
      if (gone) return;
      if (there) back();
      // Still here after that? Then it failed once more: ask again, less often
      timer = setTimeout(look, there ? 3 * ASK_AGAIN_MS : ASK_AGAIN_MS);
    };
    timer = setTimeout(look, ASK_AGAIN_MS);
    window.addEventListener("online", look);
    return () => {
      gone = true;
      clearTimeout(timer);
      window.removeEventListener("online", look);
    };
  }, [waiting]);
  return waiting;
}

export function ErrorState({
  title = "This could not be loaded",
  text,
  onRetry,
  action,
  ...props
}) {
  const waiting = useComeBack(onRetry);
  return (
    <div role="alert">
      <EmptyState
        icon="alert"
        tone="danger"
        title={title}
        text={
          waiting
            ? "Aawas cannot be reached at the moment. This page will load automatically as soon as the connection is back."
            : text
        }
        action={
          (onRetry || action) && (
            <>
              {onRetry && <Button onClick={onRetry}>{waiting ? "Try now" : "Try again"}</Button>}
              {action}
            </>
          )
        }
        {...props}
      />
    </div>
  );
}
