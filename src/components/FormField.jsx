import { forwardRef } from "react";
import { CircleAlert } from "lucide-react";

/**
 * Labelled input. Validation messages come from react-hook-form (`error`), are
 * tied to the input with aria-describedby and announced via role="alert".
 */
const FormField = forwardRef(({ label, icon: Icon, error, hint, className = "", id, ...rest }, ref) => {
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="relative">
        {Icon && (
          <Icon aria-hidden="true" className={`pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 ${error ? "text-danger" : "text-ink-3"}`} />
        )}
        <input
          ref={ref}
          id={id}
          className={`input ${Icon ? "input-with-icon" : ""} ${className}`}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
      </div>
      {error && (
        <p id={errId} role="alert" className="field-error">
          <CircleAlert aria-hidden="true" className="mt-0.5" />
          {error.message}
        </p>
      )}
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  );
});

FormField.displayName = "FormField";
export default FormField;
