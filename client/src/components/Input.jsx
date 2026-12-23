// Shared form fields with label, hint and error message.
// <Input label="Email" type="email" icon="mail" error={errors.email} value={email} onChange={...} />
// <Textarea label="Message" rows={4} optional ... />   <Select label="District">{options}</Select>
// The error stands under its own field and is read out with it (aria-describedby).
import Icon from "./Icon.jsx";

function Field({ id, label, optional, hint, error, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
          {optional && <span className="font-normal text-muted"> (optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-note`} className="mt-2 flex items-start gap-2 text-sm text-danger">
          <Icon name="alert" className="mt-0.5 h-4 w-4" />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-note`} className="mt-2 text-sm text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

// What every kind of field needs to be tied to its label, hint and error
const fieldProps = (id, { hint, error }) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error || hint ? `${id}-note` : undefined,
});

export default function Input({
  label,
  optional,
  hint,
  error,
  id,
  icon,
  right,
  className = "",
  ...props
}) {
  const inputId = id ?? props.name;
  return (
    <Field {...{ label, optional, hint, error, className }} id={inputId}>
      <div className="relative">
        {icon && (
          <Icon
            name={icon}
            className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-muted"
          />
        )}
        <input
          {...fieldProps(inputId, { hint, error })}
          className={`field ${icon ? "pl-10" : ""} ${right ? "pr-12" : ""} ${error ? "field-error" : ""}`}
          {...props}
        />
        {right && <div className="absolute top-0 right-0">{right}</div>}
      </div>
    </Field>
  );
}

export function Textarea({ label, optional, hint, error, id, className = "", ...props }) {
  const inputId = id ?? props.name;
  return (
    <Field {...{ label, optional, hint, error, className }} id={inputId}>
      <textarea
        {...fieldProps(inputId, { hint, error })}
        className={`field ${error ? "field-error" : ""}`}
        {...props}
      />
    </Field>
  );
}

export function Select({ label, optional, hint, error, id, className = "", children, ...props }) {
  const inputId = id ?? props.name;
  return (
    <Field {...{ label, optional, hint, error, className }} id={inputId}>
      <div className="relative">
        <select
          {...fieldProps(inputId, { hint, error })}
          className={`field appearance-none pr-10 ${error ? "field-error" : ""}`}
          {...props}
        >
          {children}
        </select>
        <Icon
          name="chevronDown"
          className="pointer-events-none absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2 text-muted"
        />
      </div>
    </Field>
  );
}
