import { useState, useEffect, useCallback } from "react";
import { Clock, MessageSquare, Check, X, Users, MapPin, TriangleAlert } from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import WhatsAppButton from "../../components/WhatsAppButton";
import Avatar from "../../components/ui/Avatar";
import StatusPill from "../../components/ui/StatusPill";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { ListSkeleton } from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { getIncomingRequests, updateRequestStatus } from "../../lib/store";
import { sendDeviceNotification } from "../../lib/notifications";
import { useLoader } from "../../lib/useLoader";

const isOpen = (r) => r.status === "pending" || r.status === "confirmed" || r.status === "accepted";
const loadIncoming = () => getIncomingRequests().filter(isOpen);

export default function TutorIncomingRequests() {
  const { status, data: requests = [], reload, setData } = useLoader(loadIncoming);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setData(loadIncoming()), [setData]);

  useEffect(() => {
    const handleStoreUpdate = (e) => {
      if (!e.detail || e.detail.key === "studypair_incoming_v1") {
        refresh();
        setTick((t) => t + 1);
      }
    };
    window.addEventListener("studypair_store_updated", handleStoreUpdate);
    return () => window.removeEventListener("studypair_store_updated", handleStoreUpdate);
  }, [refresh]);

  const newCount = requests.filter((r) => r.status === "pending").length;

  const respond = async (id, nextStatus) => {
    const updated = updateRequestStatus(id, nextStatus);
    if (!updated) {
      toast.error("Could not update that request. Please try again.");
      return;
    }
    setData(requests.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
    toast.success(nextStatus === "accepted" ? "Session accepted" : "Request declined");
    if (nextStatus === "accepted") {
      await sendDeviceNotification("Study Session Accepted!", {
        body: `You accepted ${updated.studentName || "a student"}'s request for ${updated.course}.`,
      });
    }
  };

  return (
    <AppLayout>
      <div className="animate-fade-up" data-refresh={tick}>
        <PageHeader
          title="Incoming requests"
          subtitle="Review, accept or decline study session bookings from KNUST students."
          badge={newCount > 0 ? <span className="pill pill-brand">{newCount} new</span> : null}
        />

        {status === "loading" && <ListSkeleton />}
        {status === "error" && (
          <EmptyState tone="error" icon={TriangleAlert} title="We could not load requests" body="Something went wrong reading your requests." action={{ label: "Try again", onClick: reload }} />
        )}

        {status === "ready" &&
          (requests.length > 0 ? (
            <ul className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-3">
              {requests.map((req) => (
                <li key={req.id} className="card grid gap-4 p-4 sm:p-5" style={req.status === "pending" ? { borderColor: "var(--brand-line)" } : undefined}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={req.studentName || "Student"} color={req.avatarColor || "#0E7490"} size="sm" />
                      <div className="min-w-0">
                        <h2 className="truncate font-bold">{req.studentName}</h2>
                        <p className="text-sm font-semibold text-brand-ink">{req.course}</p>
                      </div>
                    </div>
                    <StatusPill status={req.status} />
                  </div>

                  <div className="card-inset space-y-1.5 p-4">
                    <p className="flex items-center gap-2 font-semibold"><Clock aria-hidden="true" className="text-brand-ink" /> {req.when}</p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
                      <MapPin aria-hidden="true" />
                      <span>{req.place || req.location || "KNUST Campus"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{req.type === "group" ? "Group session" : "1-on-1"}</span>
                    </p>
                    {req.topic && (
                      <p className="pt-1 text-sm"><span className="font-semibold">Topic:</span> <span className="text-ink-2">{req.topic}</span></p>
                    )}
                    {req.message && (
                      <p className="flex items-start gap-2 pt-1 text-sm italic text-ink-2">
                        <MessageSquare aria-hidden="true" className="mt-0.5" /> “{req.message}”
                      </p>
                    )}
                  </div>

                  {req.status === "pending" ? (
                    <div className="grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => respond(req.id, "rejected")} className="btn btn-secondary">
                        <X aria-hidden="true" /> Decline
                      </button>
                      <button type="button" onClick={() => respond(req.id, "accepted")} className="btn btn-success">
                        <Check aria-hidden="true" /> Accept
                      </button>
                    </div>
                  ) : req.status === "accepted" || req.status === "confirmed" ? (
                    <WhatsAppButton
                      phone={req.studentPhone}
                      message={`Hi ${req.studentName}, this is your tutor for ${req.course} on StudyPair regarding your accepted session (${req.when}).`}
                      label="Message student on WhatsApp"
                      className="btn btn-success btn-block no-underline"
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Users}
              title="No incoming requests"
              body="When students book sessions for your courses, they will appear here. Make sure you have a course and open availability."
              action={{ label: "Set your availability", to: "/app/tutor/availability" }}
            />
          ))}
      </div>
    </AppLayout>
  );
}
