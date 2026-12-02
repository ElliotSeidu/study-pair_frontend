/** Page title block: h1 + optional subtitle, badge and actions. */
export default function PageHeader({ title, subtitle, badge, actions }) {
  return (
    <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-h1 font-extrabold">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="mt-1.5 max-w-[60ch] text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
