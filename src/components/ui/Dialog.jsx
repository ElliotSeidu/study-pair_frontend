import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

/**
 * Native modal <dialog>. The browser provides the top layer, inert page, focus
 * containment, Esc handling and focus return. We only open it on mount/open and
 * light-dismiss on backdrop click.
 */
export default function Dialog({ open = true, onClose, title, children, hideClose = false, className = "" }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const onBackdropClick = (e) => {
    if (e.target !== e.currentTarget) return;
    const r = e.currentTarget.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) onClose?.();
  };

  return (
    <dialog ref={ref} className={`sheet ${className}`} aria-labelledby={titleId} onClose={() => onClose?.()} onClick={onBackdropClick}>
      <div className="flex items-start justify-between gap-4 px-5 pb-2 pt-5">
        <h2 id={titleId} className="text-h3 font-bold">{title}</h2>
        {!hideClose && (
          <button type="button" className="btn btn-ghost btn-icon -me-2 -mt-1.5" onClick={() => onClose?.()} aria-label="Close dialog">
            <X aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="px-5 pb-5">{children}</div>
    </dialog>
  );
}
