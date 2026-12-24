// Short messages: in the bottom corner on computers, under the header on phones, where the bottom of
// the screen holds the buttons ("Home saved", "Link copied").
//   const toast = useToast();
//   toast("Link copied");                                success (default)
//   toast("The link could not be copied", { tone: "error" });
// Only for things the page doesn't show by itself. Problems with a form belong in the form (Notice).
// <ToastProvider> wraps the app in main.jsx.
import { createContext, useCallback, useContext, useRef, useState } from "react";
import Icon from "../components/Icon.jsx";

const ToastContext = createContext(() => {});
const DURATION_MS = 5000;

const TONES = {
  success: { icon: "check", color: "text-success" },
  error: { icon: "alert", color: "text-danger" },
  info: { icon: "info", color: "text-info" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (message, { tone = "success" } = {}) => {
      const id = nextId.current++;
      setToasts((all) => [...all.slice(-2), { id, message, tone }]); // at most 3 on screen
      setTimeout(() => dismiss(id), DURATION_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 z-[1200] flex flex-col items-center gap-2 max-sm:top-[calc(var(--spacing-header)+0.5rem)] sm:right-edge-6 sm:bottom-edge-6 sm:left-auto sm:items-end"
      >
        {toasts.map((t) => {
          const { icon, color } = TONES[t.tone] ?? TONES.success;
          return (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto flex w-full max-w-sm items-start max-sm:animate-drop sm:animate-rise gap-3 rounded-card border border-border bg-surface pl-4 shadow-lift"
            >
              <Icon name={icon} className={`mt-3.5 h-5 w-5 ${color}`} />
              <p className="flex-1 py-3 font-medium">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Close message"
                className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-text"
              >
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
