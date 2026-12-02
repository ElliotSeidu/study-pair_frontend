import { Link } from "react-router-dom";

/** Brand mark: inline SVG so it follows the theme through currentColor / tokens. */
export function LogoMark({ className = "" }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      <g fill="none" stroke="var(--on-brand)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 9.5h6a3.5 3.5 0 0 1 3.5 3.5v11a2.5 2.5 0 0 0-2.5-2.5h-7z" />
        <path d="M25.5 9.5h-6A3.5 3.5 0 0 0 16 13v11a2.5 2.5 0 0 1 2.5-2.5h7z" />
      </g>
    </svg>
  );
}

export default function Logo({ size = "md", to = "/", clickable = true, hideTextBelow = false }) {
  const sizes = {
    sm: { mark: "size-8", text: "text-lg" },
    md: { mark: "size-9", text: "text-xl" },
    lg: { mark: "size-12", text: "text-2xl" },
  };
  const s = sizes[size] ?? sizes.md;
  const content = (
    <>
      <LogoMark className={`${s.mark} shrink-0`} />
      <span className={`font-display ${s.text} font-bold tracking-tight text-ink ${hideTextBelow ? "max-[26rem]:sr-only" : ""}`}>
        StudyPair
      </span>
    </>
  );

  if (!clickable || to === null) return <div className="flex items-center gap-2.5 select-none">{content}</div>;
  return (
    <Link to={to} className="flex min-h-11 min-w-11 items-center justify-center gap-2.5 no-underline" aria-label="StudyPair home">
      {content}
    </Link>
  );
}
