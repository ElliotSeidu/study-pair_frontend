import { Link } from "react-router-dom";

/** Empty / error state with a helpful next action. `action` = { label, to } or { label, onClick }. */
export default function EmptyState({ icon: Icon, title, body, action, tone = "neutral", className = "" }) {
  return (
    <div className={`flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center ${className}`}>
      {Icon && (
        <span className={`grid size-14 place-items-center rounded-2xl text-2xl ${tone === "error" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-ink"}`}>
          <Icon aria-hidden="true" />
        </span>
      )}
      <h2 className="text-h3 font-bold">{title}</h2>
      {body && <p className="max-w-[44ch] text-ink-2">{body}</p>}
      {action &&
        (action.to ? (
          <Link to={action.to} className="btn btn-primary mt-1 no-underline">{action.label}</Link>
        ) : (
          <button type="button" onClick={action.onClick} className="btn btn-primary mt-1">{action.label}</button>
        ))}
    </div>
  );
}
