// Pop-up window over the page. Closes with Escape, the X or a click outside.
// <Dialog title="Edit listing" onClose={close}>
//   ...
//   <DialogActions> <Button variant="secondary">Cancel</Button> <Button>Save</Button> </DialogActions>
// </Dialog>
// <ConfirmDialog title="Cancel this booking?" text="..." confirmLabel="Cancel booking" danger
//                onConfirm={...} onClose={close} busy={busy} error={error} />
// <Drawer title="Filters" onClose={close} footer={<Button>Show 14 homes</Button>}>...</Drawer>
// Layers: navbar 1000 < pop-ups 1100 < toasts 1200 < full-screen photo viewer 2000.
// They are drawn straight into <body> (Overlay), so no box they are opened from can hide them.
import { useId } from "react";
import { createPortal } from "react-dom";
import { useModal } from "../hooks/useModal.js";
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";
import Notice from "./Notice.jsx";

function TitleBar({ id, title, onClose }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border py-3.5 pr-3.5 pl-5 sm:pl-7">
      <h2 id={id} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-subtle text-text transition-colors hover:bg-border"
      >
        <Icon name="x" className="h-5 w-5" />
      </button>
    </div>
  );
}

// The darkened page behind a pop-up. A click on it closes the pop-up.
function Overlay({ onClose, className = "", children }) {
  return createPortal(
    <div
      className={`fixed inset-0 z-[1100] flex animate-fade-in bg-night/60 ${className}`}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      {children}
    </div>,
    document.body,
  );
}

export default function Dialog({ title, onClose, children, wide = false }) {
  const titleId = useId();
  const ref = useModal(onClose);
  return (
    <Overlay onClose={onClose} className="items-end justify-center sm:items-center sm:p-6">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex max-h-[92dvh] w-full animate-rise flex-col overflow-hidden rounded-t-hero bg-surface shadow-lift outline-none sm:rounded-hero ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        <TitleBar id={titleId} title={title} onClose={onClose} />
        <div className="scroll-card overflow-y-auto overscroll-contain p-5 pb-edge-5 sm:p-7">
          {children}
        </div>
      </div>
    </Overlay>
  );
}

// The buttons at the end of a dialog: main one on the right (on phones: on top). In a pop-up that is
// higher than the screen they stay in view while the rest scrolls (.dialog-actions in index.css).
export function DialogActions({ children }) {
  return <div className="dialog-actions">{children}</div>;
}

// Asks before something that can't easily be undone
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  cancelLabel = "Go back",
  danger = false,
  busy = false,
  error,
  onConfirm,
  onClose,
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
      <DialogActions>
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={busy}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// A panel at the left edge, as high as the screen (filters on phones)
export function Drawer({ title, onClose, footer, children }) {
  const titleId = useId();
  const ref = useModal(onClose);
  return (
    <Overlay onClose={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex h-dvh w-full max-w-md animate-slide-in flex-col bg-surface pb-safe-b pl-safe-l shadow-lift outline-none sm:rounded-r-hero"
      >
        <TitleBar id={titleId} title={title} onClose={onClose} />
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">{children}</div>
        {footer && <div className="shrink-0 border-t border-border p-4 sm:px-6">{footer}</div>}
      </div>
    </Overlay>
  );
}
