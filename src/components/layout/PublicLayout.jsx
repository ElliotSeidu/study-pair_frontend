import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, ArrowRight, LogIn, X } from "lucide-react";
import Logo from "../Logo";
import ThemeToggle from "../ThemeToggle";
import { useAuth } from "../../context/AuthContext";

const PUBLIC_LINKS = [
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/guidelines", label: "Guidelines" },
  { to: "/privacy", label: "Privacy" },
];

export default function PublicLayout({ children, anchors = [] }) {
  const { isAuthenticated, user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.email?.startsWith("admin@");
  const isTutor = user?.role === "tutor";
  const workspacePath = isAdmin ? "/app/admin" : isTutor ? "/app/tutor/requests" : "/app/tutors";
  const cta = isAuthenticated ? { to: workspacePath, label: "Go to workspace", icon: ArrowRight } : { to: "/sign-in", label: "Sign in", icon: LogIn };
  const CtaIcon = cta.icon;

  // In-page anchor links: remember which one was used so the nav shows where you are.
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const closeMenu = () => document.getElementById("public-menu")?.hidePopover?.();
  // Pages with anchors (the landing page) show those instead of repeating the footer links.
  const links = anchors.length === 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only-focusable btn btn-primary fixed start-3 top-3 z-[70]">Skip to content</a>

      <header className="app-header vt-shell-header">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-4 md:px-0">
          <Logo hideTextBelow />

          <nav aria-label="Primary" className="ms-8 hidden items-center gap-1 lg:flex">
            {anchors.map(({ href, label }) => (
              <a key={href} href={href} className="nav-link" aria-current={hash === href ? "location" : undefined} onClick={() => setHash(href)}>{label}</a>
            ))}
            {links && PUBLIC_LINKS.map(({ to, label }) => (
              <NavLink key={to} to={to} viewTransition className="nav-link">{label}</NavLink>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-1">
            <ThemeToggle />
            <Link to={cta.to} viewTransition className="btn btn-primary btn-sm hidden no-underline lg:inline-flex">
              <CtaIcon aria-hidden="true" /> {cta.label}
            </Link>

            {/* Mobile menu: native popover, no JS state */}
            <button type="button" popoverTarget="public-menu" className="btn btn-ghost btn-icon lg:hidden" aria-label="Open menu" style={{ anchorName: "--public-menu" }}>
              <Menu aria-hidden="true" />
            </button>
            <div id="public-menu" popover="auto" className="panel" data-anchor style={{ positionAnchor: "--public-menu" }} aria-label="Menu">
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <span className="font-display font-bold">Menu</span>
                <button type="button" popoverTarget="public-menu" popoverTargetAction="hide" className="btn btn-ghost btn-icon -me-2" aria-label="Close menu"><X aria-hidden="true" /></button>
              </div>
              <nav aria-label="Mobile" className="flex flex-col gap-1 p-2">
                {anchors.map(({ href, label }) => (
                  <a key={href} href={href} className="nav-link" aria-current={hash === href ? "location" : undefined} onClick={() => { setHash(href); closeMenu(); }}>{label}</a>
                ))}
                {links && PUBLIC_LINKS.map(({ to, label }) => (
                  <NavLink key={to} to={to} viewTransition className="nav-link" onClick={() => document.getElementById("public-menu")?.hidePopover?.()}>{label}</NavLink>
                ))}
                <Link to={cta.to} viewTransition className="btn btn-primary mt-1 no-underline" onClick={() => document.getElementById("public-menu")?.hidePopover?.()}>
                  <CtaIcon aria-hidden="true" /> {cta.label}
                </Link>
              </nav>
            </div>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="w-full flex-1 outline-none">{children}</main>

      <footer className="mt-auto border-t border-line bg-surface-1 px-4 py-10 md:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <Logo size="sm" />
            <p className="text-sm text-ink-3">© 2026 StudyPair KNUST. All rights reserved.</p>
            <a href="mailto:support@studypair.knust.edu.gh" className="text-sm font-semibold text-brand-ink underline underline-offset-2">support@studypair.knust.edu.gh</a>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-2">
            {PUBLIC_LINKS.map(({ to, label }) => (
              <Link key={to} to={to} viewTransition className="inline-flex min-h-11 items-center px-3 text-ink-2 no-underline hover:text-ink hover:underline">{label}</Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
