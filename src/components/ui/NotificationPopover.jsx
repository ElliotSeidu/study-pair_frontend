import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, BellOff } from "lucide-react";
import { getNotifications } from "../../lib/store";
import { useTutorMode } from "../../context/TutorModeContext";

const strip = (html = "") => html.replace(/<[^>]*>/g, "");

/**
 * Bell + native popover. Anchored with CSS anchor positioning (flips at the
 * viewport edge); without it the panel is pinned under the header, inset from
 * both screen edges, so it never overflows on phones.
 *
 * `items` lets the admin shell supply its own alerts: [{ id, title, body, onSelect }].
 */
export default function NotificationPopover({ items, footerTo = "/app/notifications", footerLabel = "View all notifications", label = "Notifications" }) {
  const { isTutorMode } = useTutorMode();
  const [stored, setStored] = useState(() => (items ? [] : getNotifications()));
  const panelId = useId();
  const anchor = `--bell-${panelId.replace(/[^a-z0-9]/gi, "")}`;

  useEffect(() => {
    if (items) return;
    const onUpdate = () => setStored(getNotifications());
    window.addEventListener("studypair_store_updated", onUpdate);
    return () => window.removeEventListener("studypair_store_updated", onUpdate);
  }, [items]);

  const rows = items
    ? items
    : stored
        .filter((n) => n.audience !== "tutor" || isTutorMode)
        .slice(0, 5)
        .map((n) => ({ id: n.id, title: n.title, body: strip(n.message), time: n.time, unread: n.unread }));
  const unread = items ? items.length : rows.filter((r) => r.unread).length;

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        className="btn btn-ghost btn-icon relative"
        style={{ anchorName: anchor }}
        aria-label={unread ? `${label}, ${unread} unread` : label}
      >
        <Bell aria-hidden="true" />
        {unread > 0 && <span className="absolute end-2.5 top-2.5 size-2.5 rounded-full bg-danger ring-2 ring-surface-0" aria-hidden="true" />}
      </button>

      <div id={panelId} popover="auto" className="panel" data-anchor style={{ positionAnchor: anchor }} aria-label={label}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-base font-bold">{label}</h2>
          {unread > 0 && <span className="pill pill-brand">{unread} new</span>}
        </div>
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id}>
                {r.onSelect ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      const panel = e.currentTarget.closest("[popover]");
                      r.onSelect();
                      panel?.hidePopover?.();
                    }}
                    className="block min-h-11 w-full px-4 py-3 text-start hover:bg-surface-3"
                  >
                    <Row r={r} />
                  </button>
                ) : (
                  <div className="px-4 py-3"><Row r={r} /></div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-ink-2">
            <BellOff aria-hidden="true" className="size-6 text-ink-3" />
            <p>You are all caught up.</p>
          </div>
        )}
        {footerTo && (
          <Link to={footerTo} viewTransition className="flex min-h-11 items-center justify-center border-t border-line px-4 py-3 text-sm font-semibold text-brand-ink no-underline hover:bg-surface-3">
            {footerLabel}
          </Link>
        )}
      </div>
    </>
  );
}

function Row({ r }) {
  return (
    <div className="flex gap-3">
      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${r.unread || r.onSelect ? "bg-brand" : "bg-transparent"}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold leading-snug">{r.title}</p>
        {r.body && <p className="mt-0.5 line-clamp-2 text-sm text-ink-2">{r.body}</p>}
        {r.time && <p className="mt-1 text-xs text-ink-3">{r.time}</p>}
      </div>
    </div>
  );
}
