import { useMemo, useState, useEffect, useCallback } from "react";
import { Navigate } from "react-router-dom";
import { Inbox, History, TriangleAlert } from "lucide-react";
import AppLayout from "../components/layout/AppLayout";
import RequestCard from "../components/RequestCard";
import SessionDetailsModal from "../components/SessionDetailsModal";
import EmptyState from "../components/ui/EmptyState";
import { ListSkeleton } from "../components/ui/Skeleton";
import { toast } from "../components/ui/Toast";
import { getRequests, updateRequestStatus } from "../lib/store";
import { useTutorMode } from "../context/TutorModeContext";
import { useLoader } from "../lib/useLoader";

const TABS = [
  { key: "active", label: "Active" },
  { key: "history", label: "History" },
];
const loadRequests = () => getRequests();

export default function MyRequests() {
  const { isTutorMode } = useTutorMode();
  const [activeTab, setActiveTab] = useState("active");
  const { status, data: requests = [], reload, setData } = useLoader(loadRequests);
  const [selectedSession, setSelectedSession] = useState(null);

  const refresh = useCallback(() => setData(getRequests()), [setData]);

  useEffect(() => {
    const handleStoreUpdate = (e) => {
      if (!e.detail || e.detail.key === "studypair_requests_v2") refresh();
    };
    window.addEventListener("studypair_store_updated", handleStoreUpdate);
    return () => window.removeEventListener("studypair_store_updated", handleStoreUpdate);
  }, [refresh]);

  const handleCancel = (id) => {
    const updated = updateRequestStatus(id, "cancelled");
    if (updated) {
      refresh();
      toast.success("Request cancelled");
    } else {
      toast.error("Could not cancel that request. Please try again.");
    }
  };

  const counts = useMemo(() => {
    const isActive = (r) => r.status === "pending" || r.status === "confirmed" || r.status === "accepted";
    return { active: requests.filter(isActive).length, history: requests.filter((r) => !isActive(r)).length };
  }, [requests]);

  const filtered = useMemo(
    () =>
      requests.filter((r) =>
        activeTab === "active"
          ? r.status === "pending" || r.status === "confirmed" || r.status === "accepted"
          : r.status === "rejected" || r.status === "cancelled" || r.status === "completed"
      ),
    [requests, activeTab]
  );

  if (isTutorMode) return <Navigate to="/app/tutor/requests" replace />;

  return (
    <AppLayout>
      <div className="animate-fade-up">
        <header className="mb-5">
          <h1 className="text-h1 font-extrabold">My requests</h1>
          <p className="mt-1.5 text-ink-2">Track the sessions you have asked for.</p>
        </header>

        <div role="tablist" aria-label="Request status" className="tabs mb-5 max-w-md">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              id={`req-tab-${key}`}
              role="tab"
              type="button"
              aria-selected={activeTab === key}
              aria-controls="req-panel"
              tabIndex={activeTab === key ? 0 : -1}
              onClick={() => setActiveTab(key)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  const next = key === "active" ? "history" : "active";
                  setActiveTab(next);
                  requestAnimationFrame(() => document.getElementById(`req-tab-${next}`)?.focus());
                }
              }}
              className="tab"
            >
              {label} {status === "ready" && <span className="ms-1 text-ink-3">{counts[key]}</span>}
            </button>
          ))}
        </div>

        <div id="req-panel" role="tabpanel" aria-labelledby={`req-tab-${activeTab}`}>
          {status === "loading" && <ListSkeleton />}

          {status === "error" && (
            <EmptyState tone="error" icon={TriangleAlert} title="We could not load your requests" body="Something went wrong reading your requests." action={{ label: "Try again", onClick: reload }} />
          )}

          {status === "ready" &&
            (filtered.length > 0 ? (
              <ul className="grid max-w-3xl gap-3 [grid-template-columns:minmax(0,1fr)]">
                {filtered.map((request) => (
                  <li key={request.id}>
                    <RequestCard request={request} onCancel={handleCancel} onViewDetails={setSelectedSession} />
                  </li>
                ))}
              </ul>
            ) : activeTab === "active" ? (
              <EmptyState icon={Inbox} title="No active requests yet" body="Browse tutors and request a study session. It will show up here." action={{ label: "Find a tutor", to: "/app/tutors" }} />
            ) : (
              <EmptyState icon={History} title="No history yet" body="Cancelled, declined and completed sessions will show up here." />
            ))}
        </div>
      </div>

      <SessionDetailsModal isOpen={!!selectedSession} session={selectedSession} onClose={() => setSelectedSession(null)} />
    </AppLayout>
  );
}
