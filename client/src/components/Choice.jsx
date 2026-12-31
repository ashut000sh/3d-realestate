// Something to tick, with its text. The whole framed row can be clicked.
// <Checkbox name="alerts" label="Notify me about new homes" hint="By email" checked={on} onChange={...} />
// <Radio name="reason" value="fake" label="Fake listing" checked={reason === "fake"} onChange={...} />
// Several Radios with the same name belong in a <fieldset> with a <legend>.
// icon: a large sign above the text, for two or three choices beside each other
import Icon from "./Icon.jsx";

function Choice({ type, icon, label, hint, className = "", ...props }) {
  if (icon) {
    return (
      <label
        className={`group/choice relative flex cursor-pointer flex-col gap-4 rounded-card border-2 border-transparent bg-surface p-4 shadow-soft ring-1 ring-ink/8 transition hover:shadow-raise has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${className}`}
      >
        <input type={type} className="tick absolute top-4 right-4 outline-none" {...props} />
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-photo bg-primary-soft text-primary transition-colors group-has-checked/choice:bg-primary group-has-checked/choice:text-on-ink"
        >
          <Icon name={icon} />
        </span>
        <span>
          <span className="block text-lg font-semibold tracking-tight">{label}</span>
          {hint && <span className="block text-sm text-muted">{hint}</span>}
        </span>
      </label>
    );
  }
  return (
    <label
      className={`flex min-h-13 cursor-pointer items-start gap-3 rounded-photo border border-control/50 bg-surface px-4 py-3.5 transition-colors hover:border-text has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary has-disabled:cursor-default has-disabled:opacity-60 ${className}`}
    >
      <input type={type} className="tick mt-0.5 outline-none" {...props} />
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export const Checkbox = (props) => <Choice type="checkbox" {...props} />;
export const Radio = (props) => <Choice type="radio" {...props} />;

// On or off, takes effect at once (no Save button needed).
// <Switch label="Email me about updates" hint="..." checked={on} onChange={toggle} disabled={saving} />
// hideLabel: the label is only for screen readers, where the page already says it.
export function Switch({ label, hint, hideLabel = false, checked, onChange, disabled }) {
  return (
    <label
      className={`flex min-h-11 items-start gap-4 has-disabled:opacity-60 ${disabled ? "" : "cursor-pointer"}`}
    >
      <span className={hideLabel ? "sr-only" : "min-w-0 flex-1 py-2.5"}>
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-muted">{hint}</span>}
      </span>
      <span className="relative my-2.5 h-6 w-11 shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="peer absolute inset-0 h-full w-full cursor-[inherit] appearance-none rounded-full bg-control transition-colors checked:bg-primary"
        />
        <span className="pointer-events-none absolute top-1 left-1 h-4 w-4 rounded-full bg-surface transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
