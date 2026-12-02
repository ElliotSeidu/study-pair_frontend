import { forwardRef, useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";

const AuthPasswordField = forwardRef(({ label, error, hint, id, className = "", ...rest }, ref) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-on-surface dark:text-ink">
        {label}
      </label>
      <div className="relative">
        <Lock
          className={`absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 ${
            error ? "text-error" : "text-outline dark:text-ink-3"
          }`}
        />
        <input
          ref={ref}
          id={id}
          type={visible ? "text" : "password"}
          className={`w-full rounded-lg border py-3 pl-10 pr-10 outline-none transition-colors duration-150
            bg-surface-container-lowest text-on-surface placeholder-outline-variant/70
            dark:bg-white/5 dark:text-white dark:placeholder-ink-3
            ${
              error
                ? "border-error bg-error/5 focus:border-error focus:ring-1 focus:ring-error"
                : "border-outline-variant focus:border-student-teal focus:ring-1 focus:ring-student-teal dark:border-white/10"
            } ${className}`}
          {...rest}
        />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-outline transition-colors hover:text-on-surface-variant dark:text-ink-3 dark:hover:text-white/70"
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {error ? (
        <p className="text-xs text-error">{error.message}</p>
      ) : (
        hint && <p className="text-xs text-on-surface-variant dark:text-ink-3">{hint}</p>
      )}
    </div>
  );
});

AuthPasswordField.displayName = "AuthPasswordField";
export default AuthPasswordField;