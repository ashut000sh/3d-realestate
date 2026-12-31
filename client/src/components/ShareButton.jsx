// Share a listing, its 3D tour or its place on the map.
// Phones: the system share sheet (navigator.share), which lists WhatsApp, Viber, Messenger...
// Elsewhere: a small menu with WhatsApp, Viber, Facebook and "Copy link".
//
// <ShareButton url={shareLink(id)} text={shareText(listing)} title={listing.title} />
// <ShareButton ... variant="words" />  without an edge, for the listing page's row
// <ShareButton ... variant="tour" />   at the top of a tour (on phones only the icon shows)
// <ShareButton ... variant="plain" label="Share location" />  a button with other words, beside a heading
// <ShareButton ... variant="invite" />  a link for one person only (Together.jsx): no Facebook
// `url` should be a /share/... link so the chat app shows a preview (utils/shareLink.js).
import { useCallback, useEffect, useId, useState } from "react";
import { useDismiss } from "../hooks/useDismiss.js";
import { useToast } from "../hooks/useToast.jsx";
import { buttonClass } from "./Button.jsx";
import Icon from "./Icon.jsx";

// Clipboard API needs https (or localhost) and a focused page. If it's missing or refuses,
// fall back to the old way.
async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // try the fallback below
    }
  }
  const box = document.createElement("textarea");
  box.value = value;
  box.setAttribute("readonly", "");
  box.style.cssText = "position:fixed;opacity:0;top:0;left:0";
  document.body.appendChild(box);
  box.select();
  const ok = document.execCommand("copy");
  box.remove();
  if (!ok) throw new Error("copy failed");
}

const VARIANTS = {
  labelled: buttonClass({ variant: "secondary", className: "w-full" }),
  plain: buttonClass({ variant: "secondary" }),
  invite: buttonClass({ variant: "sun", className: "w-full" }),
  words: buttonClass({ variant: "ghost", size: "sm", className: "px-3" }),
  tour: "tour-panel inline-flex h-13 items-center justify-center gap-2 px-5 font-semibold max-sm:w-13 max-sm:px-0 sm:h-14",
};

// "words": the button reaches 12 px past the page's edge, its menu does not
const MENU_SIDE = {
  words: "right-3",
  plain: "right-0 max-sm:right-auto max-sm:left-0",
  invite: "left-0",
};

const ROW =
  "flex h-11 w-full items-center gap-3 rounded-md px-3 font-medium transition-colors hover:bg-subtle";

export default function ShareButton({
  url,
  text,
  title,
  label = "Share",
  variant = "labelled",
  className = "",
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const boxRef = useDismiss(open, close);
  const panelId = useId();
  const message = `${text}: ${url}`;

  // "Link copied" on the button for a moment
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleClick() {
    // Phones (touch screens) with the share sheet: use it
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return; // closed the sheet
        // anything else (e.g. not allowed here): fall through to the menu
      }
    }
    setOpen((v) => !v);
  }

  async function handleCopy() {
    try {
      await copyText(url);
      setCopied(true);
      toast("Link copied");
    } catch {
      toast("The link could not be copied", { tone: "error" });
    }
    close();
  }

  const encoded = encodeURIComponent(message);
  const targets = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encoded}` },
    { label: "Viber", href: `viber://forward?text=${encoded}` },
    variant !== "invite" && {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
  ].filter(Boolean);

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className={VARIANTS[variant]}
      >
        <Icon name={copied ? "check" : "share"} />
        <span className={variant === "tour" || variant === "words" ? "max-sm:sr-only" : ""}>
          {copied ? "Copied" : label}
        </span>
      </button>

      {open && (
        <div
          id={panelId}
          className={`${MENU_SIDE[variant] ?? "right-0"} absolute z-40 mt-2 w-64 origin-top-right animate-drop rounded-card bg-surface p-2 text-text shadow-lift ring-1 ring-ink/5`}
        >
          <button type="button" onClick={handleCopy} className={ROW}>
            <Icon name="copy" className="h-5 w-5 text-muted" /> Copy link
          </button>
          {targets.map((t) => (
            <a
              key={t.label}
              href={t.href}
              target={t.label === "Viber" ? undefined : "_blank"}
              rel="noopener noreferrer"
              onClick={close}
              className={ROW}
            >
              <Icon name="external" className="h-5 w-5 text-muted" /> {t.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
