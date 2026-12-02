import { NavLink } from "react-router-dom";
import {
  Search,
  ListTodo,
  ClipboardCheck,
  Bell,
  User,
  BookMarked,
  CalendarClock,
  Inbox,
  Download,
  ShieldAlert,
  GraduationCap,
} from "lucide-react";
import ThemeToggle from "../ThemeToggle";
import Logo from "../Logo";
import NotificationPopover from "../ui/NotificationPopover";
import { Toaster } from "../ui/Toast";
import { useTutorMode } from "../../context/TutorModeContext";
import { useAuth } from "../../context/AuthContext";
import { usePwaInstall } from "../../lib/pwa";

const STUDENT_NAV = [
  { to: "/app/tutors", label: "Browse", icon: Search },
  { to: "/app/my-requests", label: "My Requests", short: "Requests", icon: ListTodo },
  { to: "/app/notifications", label: "Notifications", short: "Alerts", icon: Bell },
  { to: "/app/profile", label: "Profile", icon: User },
];

const TUTOR_NAV = [
  { to: "/app/tutor/requests", label: "Incoming Requests", short: "Requests", icon: Inbox },
  { to: "/app/tutor/courses", label: "My Courses", short: "Courses", icon: BookMarked },
  { to: "/app/tutor/applications", label: "My Applications", short: "Apply", icon: ClipboardCheck },
  { to: "/app/tutor/availability", label: "My Availability", short: "Times", icon: CalendarClock },
  { to: "/app/notifications", label: "Notifications", short: "Alerts", icon: Bell, desktopOnly: true },
  { to: "/app/profile", label: "Profile", icon: User },
];

/**
 * App shell. Sidebar from 768px up, bottom tab bar below. The document scrolls
 * (not an inner container) so sticky/scroll-driven features and mobile browser
 * chrome behave natively.
 */
export default function AppLayout({ children }) {
  const { user } = useAuth();
  const { isTutorMode, toggleMode } = useTutorMode();
  const { canInstall, triggerInstall } = usePwaInstall();
  const isAdmin = user?.role === "admin" || user?.email?.startsWith("admin@");
  const navItems = isTutorMode ? TUTOR_NAV : STUDENT_NAV;
  const tabItems = navItems.filter((n) => !n.desktopOnly);

  return (
    <div data-app-mode={isTutorMode ? "tutor" : "student"} className="min-h-dvh md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only-focusable btn btn-primary fixed start-3 top-3 z-[70]">Skip to content</a>
      <div className="scroll-progress" aria-hidden="true" />

      {/* Desktop sidebar */}
      <aside className="vt-shell-nav sticky top-0 hidden h-dvh flex-col gap-4 border-e border-line bg-surface-0 p-4 md:flex">
        <div className="px-1 pt-1"><Logo to="/app" /></div>

        <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} viewTransition className="nav-link">
              <Icon aria-hidden="true" />
              {label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/app/admin" viewTransition className="nav-link mt-2 border border-line">
              <ShieldAlert aria-hidden="true" />
              Admin Portal
            </NavLink>
          )}
        </nav>

        <div className="flex flex-col gap-3 border-t border-line pt-3">
          {canInstall && (
            <button type="button" onClick={triggerInstall} className="btn btn-secondary btn-sm btn-block">
              <Download aria-hidden="true" /> Install app
            </button>
          )}
          <ModeSwitch isTutorMode={isTutorMode} onToggle={toggleMode} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="app-header vt-shell-header">
          <div className="md:hidden"><Logo size="sm" to="/app" hideTextBelow /></div>
          <span className="header-title hidden items-center gap-2 text-sm font-semibold text-ink-2 md:flex">
            <span className={`size-2 rounded-full bg-brand`} aria-hidden="true" />
            {isTutorMode ? "Tutor mode" : "Student mode"}
          </span>

          <div className="ms-auto flex items-center gap-1">
            <div className="md:hidden">
              <ModeSwitch isTutorMode={isTutorMode} onToggle={toggleMode} compact />
            </div>
            {canInstall && (
              <button type="button" onClick={triggerInstall} className="btn btn-ghost btn-icon md:hidden" aria-label="Install app">
                <Download aria-hidden="true" />
              </button>
            )}
            <NotificationPopover />
            <ThemeToggle />
          </div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(var(--nav-h)+2.5rem+env(safe-area-inset-bottom))] pt-5 outline-none md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Primary"
        className="vt-shell-nav fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface-0/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {tabItems.map(({ to, label, short, icon: Icon }) => (
          <NavLink key={to} to={to} viewTransition className="tab-link" aria-label={short ? `${short}: ${label}` : undefined}>
            <Icon aria-hidden="true" />
            <span aria-hidden={short ? "true" : undefined}>{short ?? label}</span>
          </NavLink>
        ))}
      </nav>

      <Toaster />
    </div>
  );
}

function ModeSwitch({ isTutorMode, onToggle, compact = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isTutorMode}
      onClick={onToggle}
      className={compact ? "btn btn-secondary btn-sm px-3" : "btn btn-secondary btn-block justify-between"}
      aria-label={compact ? "Tutor mode" : undefined}
    >
      <span className="flex items-center gap-2">
        <GraduationCap aria-hidden="true" />
        {compact ? (isTutorMode ? "Tutor" : "Student") : "Tutor mode"}
      </span>
      {!compact && (
        <span aria-hidden="true" className={`relative h-6 w-10 rounded-full border border-line-strong transition-colors ${isTutorMode ? "bg-brand" : "bg-surface-3"}`}>
          <span className={`absolute top-0.5 size-4.5 rounded-full transition-all duration-200 ${isTutorMode ? "start-[1.15rem] bg-on-brand" : "start-0.5 bg-ink-2"}`} />
        </span>
      )}
    </button>
  );
}
