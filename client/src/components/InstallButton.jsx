// "Install the app", only where that is possible (utils/installApp.js). On iPhones the button shows
// the three steps instead, because Safari has no question of its own. Takes the props of Button.
// <InstallButton variant="light" className="mt-8" />
import { useState } from "react";
import { installApp, useInstall } from "../utils/installApp.js";
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";

const STEPS = [
  { icon: "upload", text: "Press the Share button of Safari" },
  { icon: "plus", text: "Choose “Add to Home Screen”" },
  { icon: "check", text: "Press “Add”" },
];

export default function InstallButton({ className = "", ...props }) {
  const way = useInstall();
  const [open, setOpen] = useState(false);
  if (!way) return null;
  return (
    <div className={className}>
      <Button
        onClick={way === "ask" ? installApp : () => setOpen(!open)}
        aria-expanded={way === "steps" ? open : undefined}
        {...props}
      >
        <Icon name="download" className="h-5 w-5" /> Install the app
      </Button>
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
