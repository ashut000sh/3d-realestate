// "Get app": installs Aawas like an app, only where that is possible (utils/installApp.js). On iPhones the
// button shows the three steps instead, because Safari has no question of its own.
// <InstallButton className="mt-8" />   a small round button for dark ground (footer)
// <InstallButton wide />               a full-width button (phone menu)
import { useState } from "react";
import { installApp, useInstall } from "../utils/installApp.js";
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";

const STEPS = [
  { icon: "upload", text: "Select the Share button in Safari" },
  { icon: "plus", text: "Choose “Add to Home Screen”" },
  { icon: "check", text: "Select “Add”" },
];

export default function InstallButton({ wide = false, className = "" }) {
  const way = useInstall();
  const [open, setOpen] = useState(false);
  if (!way) return null;
  const press = {
    onClick: way === "ask" ? installApp : () => setOpen(!open),
    "aria-expanded": way === "steps" ? open : undefined,
  };
  return (
    <div className={className}>
      {wide ? (
        <Button variant="secondary" className="w-full" {...press}>
          <Icon name="download" className="h-5 w-5" /> Get app
        </Button>
      ) : (
        <button
          type="button"
          className="pill gap-2 bg-white/9 pr-3.5 pl-3 text-white transition-colors hover:bg-white/18"
          {...press}
        >
          <Icon name="download" className="h-4.5 w-4.5" /> Get app
        </button>
      )}
      {open && way === "steps" && (
        <ol className="mt-3 grid max-w-sm animate-rise gap-2 text-left">
          {STEPS.map((step, i) => (
            <li key={step.icon} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sun text-void">
                <Icon name={step.icon} className="h-4 w-4" />
              </span>
              <span>
                {i + 1}. {step.text}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
