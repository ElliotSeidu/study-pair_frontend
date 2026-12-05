/**
 * Admin portal. Every figure and list here comes from the API; the server enforces the admin role on
 * each endpoint (the route guard is only a convenience).
 */
import { useCallback, useEffect, useState } from "react";
import { GraduationCap, Award, CalendarCheck, Hourglass, CheckCircle2, ClipboardCheck, Search, Inbox, TriangleAlert, Check, Trash2, Mail } from "lucide-react";
import AdminLayout from "../components/layout/AdminLayout";
import EmptyState from "../components/ui/EmptyState";
import StatusPill from "../components/ui/StatusPill";
import Dialog from "../components/ui/Dialog";
import { ListSkeleton } from "../components/ui/Skeleton";
import { toast } from "../components/ui/Toast";
import { api } from "../lib/api";
import { useLoader } from "../lib/useLoader";
import { getApplications, updateApplicationStatus, refresh as refreshStore } from "../lib/store";

const loadStats = () => api.get("/admin/stats/");
const loadUsers = () => api.get("/admin/users/");
const loadMessages = () => api.get("/admin/messages/");
const loadSettings = () => api.get("/admin/settings/");

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Loading / error wrapper shared by the tabs. */
function Loaded({ state, children }) {
  if (state.status === "error") {
    return <EmptyState tone="error" icon={TriangleAlert} title="We could not load this" body={state.error?.message} action={{ label: "Try again", onClick: state.reload }} />;
  }
  if (!state.data) return <ListSkeleton />;
  return children(state.data);
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const stats = useLoader(loadStats);
  const messages = useLoader(loadMessages);
  const [applications, setApplications] = useState(() => getApplications());
  const reloadStats = stats.reload;

  useEffect(() => {
    const sync = () => setApplications(getApplications());
    window.addEventListener("studypair_store_updated", sync);
    sync(); // data may have arrived between the first render and this subscription
    refreshStore("applications");
    return () => window.removeEventListener("studypair_store_updated", sync);
  }, []);

  const pendingApplications = applications.filter((a) => a.status === "pending").length;
  const openMessages = (messages.data ?? []).filter((m) => m.status === "open").length;

  const select = (tab) => {
    setActiveTab(tab);
    if (tab === "dashboard") reloadStats();
    if (tab === "messages") messages.reload();
    if (tab === "applications") refreshStore("applications");
  };

  const alerts = [
    pendingApplications > 0 && { id: "applications", title: plural(pendingApplications, "pending application"), body: "Tutor applications are waiting for review.", tab: "applications" },
    openMessages > 0 && { id: "messages", title: plural(openMessages, "open message"), body: "Support messages need a reply.", tab: "messages" },
  ].filter(Boolean);

  return (
    <AdminLayout activeTab={activeTab} onSelectTab={select} badges={{ applications: pendingApplications, messages: openMessages }} alerts={alerts}>
      <div className="animate-fade-up flex flex-col gap-6">
        {activeTab === "dashboard" && <Loaded state={stats}>{(data) => <Overview data={data} />}</Loaded>}
        {activeTab === "users" && <Users />}
        {activeTab === "applications" && <Applications applications={applications} />}
        {activeTab === "messages" && <Messages state={messages} />}
        {activeTab === "settings" && <Settings />}
      </div>
    </AdminLayout>
  );
}

// ------------------------------------------------------------------ overview
function Overview({ data }) {
  const [range, setRange] = useState("daily");
  const series = data.activity[range];
  const max = Math.max(1, ...series.map((d) => d.count));
  const cards = [
    [GraduationCap, "Students", data.students],
    [Award, "Tutors with courses", data.tutors],
    [CalendarCheck, "Requests today", data.requestsToday],
    [Hourglass, "Pending requests", data.pendingRequests],
    [CheckCircle2, "Accepted requests", data.acceptedRequests],
    [ClipboardCheck, "Pending applications", data.pendingApplications],
  ];
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map(([Icon, label, value]) => (
          <li key={label} className="card p-4">
            <Icon aria-hidden="true" className="text-brand-ink" />
            <p className="mt-2 text-sm text-ink-2">{label}</p>
            <p className="tnum text-h2 font-bold">{value}</p>
          </li>
        ))}
      </ul>

      <section className="card p-4 sm:p-5" aria-labelledby="activity-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="activity-title" className="text-h3 font-bold">Session requests</h2>
          <div className="flex gap-2" role="group" aria-label="Range">
            {[["daily", "7 days"], ["weekly", "4 weeks"]].map(([key, label]) => (
              <button key={key} type="button" className="chip-filter" aria-pressed={range === key} onClick={() => setRange(key)}>{label}</button>
            ))}
          </div>
        </div>
        <ul className="mt-5 flex h-48 items-end gap-2">
          {series.map((d) => (
            <li key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="tnum text-sm font-semibold">{d.count}</span>
              <span className="w-full max-w-10 rounded-t-md bg-brand" style={{ height: `${(d.count / max) * 70}%`, minHeight: d.count ? "0.25rem" : "1px" }} aria-hidden="true" />
              <span className="truncate text-xs text-ink-3">{d.label}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ users
function Users() {
  const users = useLoader(loadUsers);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [confirm, setConfirm] = useState(null);

  const setActive = async (user, active) => {
    setConfirm(null);
    try {
      const saved = await api.patch(`/admin/users/${user.id}/`, { active });
      users.setData(users.data.map((u) => (u.id === saved.id ? saved : u)));
      toast.success(active ? "Account reactivated" : "Account suspended");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Loaded state={users}>
      {(list) => {
        const q = query.trim().toLowerCase();
        const shown = list.filter((u) => (role === "all" || u.role === role) && (!q || [u.name, u.email, u.subject].some((v) => v.toLowerCase().includes(q))));
        return (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1 basis-64">
                <label htmlFor="user-search" className="sr-only">Search users</label>
                <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
                <input id="user-search" type="search" className="input input-with-icon" placeholder="Search by name, email or course" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              {[["all", "All"], ["student", "Students"], ["tutor", "Tutors"], ["admin", "Admins"]].map(([key, label]) => (
                <button key={key} type="button" className="chip-filter" aria-pressed={role === key} onClick={() => setRole(key)}>{label}</button>
              ))}
            </div>
            <p className="text-sm text-ink-3" role="status">{plural(shown.length, "user")}</p>
            {shown.length === 0 ? (
              <EmptyState icon={Search} title="No users match" body="Try another search or filter." />
            ) : (
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
                {shown.map((u) => (
                  <li key={u.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="font-bold">{u.name}</p>
                      <p className="truncate text-sm text-ink-2">{u.email}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="pill pill-brand capitalize">{u.role}</span>
                        <span className={`pill ${u.active ? "pill-accepted" : "pill-declined"}`}>{u.active ? "Active" : "Suspended"}</span>
                        <span className="text-sm text-ink-3">{u.subject ? `${u.subject} · ` : ""}Joined {u.joined}</span>
                      </p>
                    </div>
                    {u.role !== "admin" && (
                      u.active ? (
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirm(u)}>Suspend</button>
                      ) : (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActive(u, true)}>Reactivate</button>
                      )
                    )}
                  </li>
                ))}
              </ul>
            )}
            {confirm && (
              <Dialog title={`Suspend ${confirm.name}?`} onClose={() => setConfirm(null)}>
                <p className="text-ink-2">They will be signed out, hidden from the tutor list, and their pending requests will be cancelled.</p>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" className="btn btn-secondary" onClick={() => setConfirm(null)} autoFocus>Cancel</button>
                  <button type="button" className="btn btn-danger" onClick={() => setActive(confirm, false)}>Suspend account</button>
                </div>
              </Dialog>
            )}
          </>
        );
      }}
    </Loaded>
  );
}

// ------------------------------------------------------------------ applications
function Applications({ applications }) {
  const [rejectingId, setRejectingId] = useState(null);
  const [note, setNote] = useState("");
  const sorted = [...applications].sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1));
  const close = () => {
    setRejectingId(null);
    setNote("");
  };

  if (sorted.length === 0) return <EmptyState icon={ClipboardCheck} title="No applications yet" body="Tutor applications will appear here for review." />;

  return (
    <ul className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-3">
      {sorted.map((app) => (
        <li key={app.id} className="card grid gap-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-bold">{app.code} - {app.title}</h2>
              <p className="text-sm text-ink-3">{app.applicantName || "Tutor applicant"} · Applied {app.appliedOn}</p>
            </div>
            <StatusPill status={app.status} />
          </div>
          {app.justification && (
            <div className="card-inset p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Why they are qualified</p>
              <p className="mt-1">{app.justification}</p>
            </div>
          )}
          {app.status === "rejected" && app.reviewNote && <p className="text-sm italic text-ink-2">Note: {app.reviewNote}</p>}
          {app.status === "pending" &&
            (rejectingId === app.id ? (
              <div className="field">
                <label htmlFor={`reject-${app.id}`} className="field-label">Reason for rejection (shown to the tutor)</label>
                <textarea id={`reject-${app.id}`} rows={2} maxLength={300} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="flex justify-end gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={close}>Cancel</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => { updateApplicationStatus(app.id, "rejected", note.trim()); close(); }}>Confirm reject</button>
                </div>
              </div>
            ) : (
              <div className="flex justify-end gap-2">
                <button type="button" className="btn btn-danger btn-sm" onClick={() => { setRejectingId(app.id); setNote(""); }}>Reject</button>
                <button type="button" className="btn btn-success btn-sm" onClick={() => updateApplicationStatus(app.id, "approved")}>
                  <Check aria-hidden="true" /> Approve
                </button>
              </div>
            ))}
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------------------ support messages
function Messages({ state }) {
  const [confirm, setConfirm] = useState(null);

  const setStatus = async (m, status) => {
    try {
      const saved = await api.patch(`/admin/messages/${m.id}/`, { status });
      state.setData(state.data.map((x) => (x.id === saved.id ? saved : x)));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (m) => {
    setConfirm(null);
    try {
      await api.delete(`/admin/messages/${m.id}/`);
      state.setData(state.data.filter((x) => x.id !== m.id));
      toast.success("Message deleted");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Loaded state={state}>
      {(list) =>
        list.length === 0 ? (
          <EmptyState icon={Inbox} title="No messages" body="Messages sent through the Contact page will appear here." />
        ) : (
          <>
            <ul className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-3">
              {list.map((m) => (
                <li key={m.id} className="card grid gap-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-bold">{m.subject}</h2>
                      <p className="text-sm text-ink-3">{m.name} · {m.email} · {m.received}</p>
                    </div>
                    <span className={`pill ${m.status === "open" ? "pill-pending" : "pill-accepted"}`}>{m.status === "open" ? "Open" : "Resolved"}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-ink-2">{m.message}</p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <a className="btn btn-secondary btn-sm no-underline" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>
                      <Mail aria-hidden="true" /> Reply
                    </a>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStatus(m, m.status === "open" ? "resolved" : "open")}>
                      {m.status === "open" ? "Mark resolved" : "Reopen"}
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirm(m)}>
                      <Trash2 aria-hidden="true" /> Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {confirm && (
              <Dialog title="Delete this message?" onClose={() => setConfirm(null)}>
                <p className="text-ink-2">This permanently removes the message from {confirm.name}.</p>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" className="btn btn-secondary" onClick={() => setConfirm(null)} autoFocus>Cancel</button>
                  <button type="button" className="btn btn-danger" onClick={() => remove(confirm)}>Delete</button>
                </div>
              </Dialog>
            )}
          </>
        )
      }
    </Loaded>
  );
}

// ------------------------------------------------------------------ settings
const SWITCHES = [
  ["publicRegistration", "Allow new sign-ups", "When off, nobody can create a new account. Existing users can still sign in."],
  ["whatsappGroups", "Share WhatsApp group links", "When off, group invite links are hidden, even for accepted requests."],
  ["maintenanceMode", "Pause new requests", "When on, students cannot send new session requests."],
];

function Settings() {
  const settings = useLoader(loadSettings);
  const { data, setData } = settings;

  const toggle = useCallback(
    async (key, value) => {
      const before = data;
      setData({ ...before, [key]: value });
      try {
        setData(await api.patch("/admin/settings/", { [key]: value }));
        toast.success("Setting saved");
      } catch (err) {
        setData(before);
        toast.error(err.message);
      }
    },
    [data, setData]
  );

  return (
    <Loaded state={settings}>
      {(values) => (
        <div className="card max-w-3xl divide-y divide-line">
          {SWITCHES.map(([key, label, help]) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center justify-between gap-4 p-4">
              <span>
                <span className="block font-bold">{label}</span>
                <span className="block text-sm text-ink-2">{help}</span>
              </span>
              <input type="checkbox" role="switch" className="size-6 shrink-0 accent-[var(--brand)]" checked={values[key]} onChange={(e) => toggle(key, e.target.checked)} />
            </label>
          ))}
          <p className="p-4 text-sm text-ink-3">Sign-ups are always limited to KNUST email addresses.</p>
        </div>
      )}
    </Loaded>
  );
}
