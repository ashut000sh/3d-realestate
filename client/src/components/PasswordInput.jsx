// Password field with a show/hide button and, for new passwords, a strength bar.
// <PasswordInput label="Password" name="password" value={v} onChange={...} error={e} />
// <PasswordInput label="New password" showStrength autoComplete="new-password" ... />
import { useState } from "react";
import { LIMITS } from "@realestate/shared";
import Icon from "./Icon.jsx";
import Input from "./Input.jsx";

// 0-4 score for the strength bar. Same minimum length as the server.
export function passwordScore(password) {
  if (!password) return 0;
  let score = password.length >= LIMITS.PASSWORD_MIN_LENGTH ? 1 : 0;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}
const SCORE_LABEL = ["Too short", "Weak", "Fair", "Good", "Strong"];
const SCORE_COLOR = ["bg-danger", "bg-danger", "bg-warning", "bg-success", "bg-success"];

export default function PasswordInput({
  showStrength = false,
  autoComplete = "current-password",
  value,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const score = passwordScore(value);
  return (
    <div>
      <Input
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        {...props}
        right={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:text-text"
            aria-label={visible ? "Hide password" : "Show password"}
          >
            <Icon name={visible ? "eyeOff" : "eye"} className="h-5 w-5" />
          </button>
        }
      />
      {showStrength && value && (
        <div className="mt-2 flex items-center gap-3" aria-live="polite">
          <div className="flex flex-1 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={`h-1 flex-1 rounded-full transition-colors ${step <= score ? SCORE_COLOR[score] : "bg-border"}`}
              />
            ))}
          </div>
          <span className="w-20 text-right text-sm text-muted">
            <span className="sr-only">Password strength: </span>
            {SCORE_LABEL[score]}
          </span>
        </div>
      )}
    </div>
  );
}
