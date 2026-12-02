import { Clock, User, Users, XCircle, CheckCircle2, MessageCircle, ExternalLink, Info, MapPin, Hourglass } from "lucide-react";
import WhatsAppButton from "./WhatsAppButton";
import Avatar from "./ui/Avatar";
import StatusPill from "./ui/StatusPill";
import { formatWhatsAppGroupLink } from "../lib/whatsapp";

export default function RequestCard({ request, onCancel, onViewDetails }) {
  const { course, when, tutorName, tutorColor, tutorPhone, type, status, reason, format, place, whatsappGroupLink } = request;
  const isPending = status === "pending";
  const isAccepted = status === "confirmed" || status === "accepted";
  const isGroup = type === "group";
  const TypeIcon = isGroup ? Users : User;

  return (
    <article className="card req-card" data-status={status} aria-label={`${course} with ${tutorName}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`text-h3 font-bold ${status === "cancelled" ? "line-through decoration-ink-3" : ""}`}>{course}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
            <span className="inline-flex items-center gap-1.5"><Clock aria-hidden="true" />{when}</span>
            {place && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden="true" />
                {format === "virtual" ? "Virtual meeting" : place}
              </span>
            )}
          </p>
        </div>
        <StatusPill status={status} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={tutorName || "Tutor"} color={tutorColor} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{tutorName}</p>
            <p className="text-sm text-ink-3">Tutor</p>
          </div>
        </div>
        <span className="chip gap-1.5">
          <TypeIcon aria-hidden="true" />
          {isGroup ? "Group" : "1-on-1"}
        </span>
      </div>

      {isPending && (
        <p className="flex items-start gap-2 rounded-lg bg-warn-soft p-3 text-sm text-warn">
          <Hourglass aria-hidden="true" className="mt-0.5" />
          <span>Waiting for your tutor. Messaging unlocks as soon as they accept.</span>
        </p>
      )}
      {status === "rejected" && reason && <p className="rounded-lg bg-danger-soft p-3 text-sm text-ink-2">{reason}</p>}
      {status === "completed" && (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-success">
          <CheckCircle2 aria-hidden="true" /> Session completed
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 sm:justify-end">
        <button type="button" onClick={() => onViewDetails?.(request)} className="btn btn-secondary btn-sm flex-1 sm:flex-none">
          <Info aria-hidden="true" /> Details
        </button>

        {isAccepted && isGroup && whatsappGroupLink && (
          <a href={formatWhatsAppGroupLink(whatsappGroupLink)} target="_blank" rel="noopener noreferrer" className="btn btn-success btn-sm flex-1 no-underline sm:flex-none">
            <MessageCircle aria-hidden="true" /> Join WhatsApp group <ExternalLink aria-hidden="true" className="size-[0.9em]" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}

        {isAccepted && (!isGroup || !whatsappGroupLink) && tutorPhone && (
          <WhatsAppButton
            phone={tutorPhone}
            message={`Hi ${tutorName}, this is regarding our accepted ${course} session on StudyPair.`}
            label="Message tutor"
            className="btn btn-success btn-sm flex-1 no-underline sm:flex-none"
          />
        )}

        {isPending && (
          <button type="button" onClick={() => onCancel?.(request.id)} className="btn btn-danger btn-sm flex-1 sm:flex-none">
            <XCircle aria-hidden="true" /> Cancel request
          </button>
        )}
      </div>
    </article>
  );
}
