import { useState } from "react";
import { Link } from "react-router-dom";
import { LayoutDashboard, Users, ClipboardCheck, ShieldAlert, Settings, ArrowLeft, LogOut } from "lucide-react";
import ThemeToggle from "../ThemeToggle";
import Logo from "../Logo";
import SignOutConfirmModal from "../SignOutConfirmModal";
import NotificationPopover from "../ui/NotificationPopover";
import { Toaster } from "../ui/Toast";
import { useAuth } from "../../context/AuthContext";

const ADMIN_NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "applications", label: "Applications", icon: ClipboardCheck },
  { id: "reports", label: "Reports", icon: ShieldAlert },
  { id: "settings", label: "Settings", icon: Settings },
];

const TAB_TITLES = {
  dashboard: "Dashboard overview",
  users: "User directory & management",
  applications: "Tutor applications",
  reports: "Flagged reports & moderation",
  settings: "Platform configuration",
};

/**
 * badges: { [tabId]: number }  -> counts shown next to nav items
 * alerts: [{ id, title, body, tab }] -> items shown in the bell popover
 */
export default function AdminLayout({ children, activeTab = "dashboard", onSelectTab, badges = {}, alerts = [] }) {
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const { user, logout } = useAuth();

  const userName = user?.fullName || "Admin System";

  const handleSignOut = () => {
    setShowSignOutConfirm(false);
    logout(); // logout() navigates to /sign-in
  };

  const select = (tabId) => onSelectTab?.(tabId);

  const alertItems = alerts.map((a) => ({ id: a.id, title: a.title, body: a.body, onSelect: () => select(a.tab) }));

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only-focusable btn btn-primary fixed start-3 top-3 z-[70]">Skip to content</a>
      <div className="scroll-progress" aria-hidden="true" />

      {/* Desktop sidebar */}
      <aside className="vt-shell-nav sticky top-0 hidden h-dvh flex-col gap-4 border-e border-line bg-surface-0 p-4 md:flex">
        <div className="px-1 pt-1"><Logo to="/app" /></div>

        <p className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5">
          <ShieldAlert aria-hidden="true" className="text-brand-ink" />
          <span className="flex flex-col leading-tight">
            <span className="text-xs font-bold uppercase tracking-wide">Admin portal</span>
            <span className="text-xs text-ink-3">Campus operations</span>
          </span>
        </p>

        <nav aria-label="Admin sections" className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {ADMIN_NAV.map(({ id, label, icon: Icon }) => {
            const count = badges[id] || 0;
            return (
              <button key={id} type="button" onClick={() => select(id)} aria-current={activeTab === id ? "page" : undefined} className="nav-link w-full justify-between text-start">
                <span className="flex items-center gap-3"><Icon aria-hidden="true" /> {label}</span>
                {count > 0 && <span className="pill pill-declined" aria-label={`${count} pending`}>{count}</span>}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <Link to="/app/tutors" viewTransition className="btn btn-secondary btn-sm no-underline"><ArrowLeft aria-hidden="true" /> Return to StudyPair</Link>
          <button type="button" onClick={() => setShowSignOutConfirm(true)} className="btn btn-danger btn-sm"><LogOut aria-hidden="true" /> Sign out</button>
          <p className="truncate px-1 pt-1 text-xs text-ink-3">{userName}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="app-header vt-shell-header">
          <div className="md:hidden"><Logo size="sm" to="/app" hideTextBelow /></div>
          <p className="header-title hidden font-display text-lg font-bold md:block" aria-hidden="true">{TAB_TITLES[activeTab]}</p>
          <div className="ms-auto flex items-center gap-1">
            <ThemeToggle />
            <NotificationPopover items={alertItems} footerTo={null} label="Admin alerts" />
            <button type="button" onClick={() => setShowSignOutConfirm(true)} className="btn btn-ghost btn-icon md:hidden" aria-label="Sign out"><LogOut aria-hidden="true" /></button>
          </div>
        </header>

        <main id="main" data-admin tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(var(--nav-h)+2.5rem+env(safe-area-inset-bottom))] pt-5 outline-none md:px-8 md:pb-12 md:pt-8">
          <h1 className="sr-only">{TAB_TITLES[activeTab]}</h1>
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav aria-label="Admin sections" className="vt-shell-nav fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface-0/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        {ADMIN_NAV.map(({ id, label, icon: Icon }) => {
          const count = badges[id] || 0;
          return (
            <button key={id} type="button" onClick={() => select(id)} aria-current={activeTab === id ? "page" : undefined} className="tab-link relative border-0 bg-transparent" aria-label={count ? `${label}, ${count} pending` : label}>
              <Icon aria-hidden="true" />
              <span aria-hidden="true">{label}</span>
              {count > 0 && <span className="absolute end-[22%] top-1.5 size-2.5 rounded-full bg-danger" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      <SignOutConfirmModal isOpen={showSignOutConfirm} onClose={() => setShowSignOutConfirm(false)} onConfirm={handleSignOut} />
      <Toaster />
    </div>
  );
}
