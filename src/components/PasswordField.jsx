import { forwardRef, useState } from "react";
import { Lock, Eye, EyeOff, CircleAlert } from "lucide-react";

const PasswordField = forwardRef(({ label, error, hint, id, className = "", ...rest }, ref) => {
  const [visible, setVisible] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="relative">
        <Lock aria-hidden="true" className={`pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 ${error ? "text-danger" : "text-ink-3"}`} />
        <input
          ref={ref}
          id={id}
          type={visible ? "text" : "password"}
          className={`input input-with-icon input-with-action ${className}`}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          autoCapitalize="none"
          spellCheck="false"
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="btn btn-ghost btn-icon absolute end-0 top-1/2 size-11 min-h-0 -translate-y-1/2"
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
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

PasswordField.displayName = "PasswordField";
export default PasswordField;
