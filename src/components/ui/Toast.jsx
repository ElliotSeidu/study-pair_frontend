import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";

let items = [];
let nextId = 1;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l(items));

function dismiss(id) {
  items = items.filter((t) => t.id !== id);
  emit();
}
function push(kind, message, ms = 4500) {
  const id = nextId++;
  items = [...items, { id, kind, message }];
  emit();
  setTimeout(() => dismiss(id), ms);
  return id;
}

/** Imperative API: toast.success("Saved"), toast.error("..."), toast.info("...") */
export const toast = {
  success: (m, ms) => push("success", m, ms),
  error: (m, ms) => push("error", m, ms),
  info: (m, ms) => push("info", m, ms),
  dismiss,
};

const ICONS = { success: CheckCircle2, error: CircleAlert, info: Info };
const COLORS = { success: "text-success", error: "text-danger", info: "text-brand-ink" };

/** Mount once. A manual popover keeps toasts in the top layer, above any open dialog. */
export function Toaster() {
  const [list, setList] = useState(items);
  const ref = useRef(null);

  useEffect(() => {
    listeners.add(setList);
    return () => listeners.delete(setList);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !el.showPopover) return;
    try {
      const open = el.matches(":popover-open");
      if (list.length && !open) el.showPopover();
      if (!list.length && open) el.hidePopover();
    } catch {
      /* popover unsupported: region stays fixed-positioned in normal flow */
    }
  }, [list]);

  return (
    <div ref={ref} popover="manual" className="toast-region" role="region" aria-label="Notifications">
      {list.map(({ id, kind, message }) => {
        const Icon = ICONS[kind];
        return (
          <div key={id} className="toast" role={kind === "error" ? "alert" : "status"}>
            <Icon className={`mt-0.5 ${COLORS[kind]}`} aria-hidden="true" />
            <p className="flex-1">{message}</p>
            <button type="button" className="btn btn-ghost btn-icon -my-2 -me-2" aria-label="Dismiss" onClick={() => dismiss(id)}>
              <X aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
