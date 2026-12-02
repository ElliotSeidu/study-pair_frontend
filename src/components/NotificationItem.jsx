import { CheckCircle2, XCircle, MessageCircle, Clock, Megaphone, Info, ExternalLink, MapPin, Check } from "lucide-react";
import WhatsAppButton from "./WhatsAppButton";
import { formatWhatsAppGroupLink } from "../lib/whatsapp";

const TYPE_CONFIG = {
  accepted: { icon: CheckCircle2, tone: "bg-success-soft text-success", label: "Accepted" },
  rejected: { icon: XCircle, tone: "bg-danger-soft text-danger", label: "Declined" },
  message: { icon: MessageCircle, tone: "bg-brand-soft text-brand-ink", label: "Message" },
  reminder: { icon: Clock, tone: "bg-warn-soft text-warn", label: "Reminder" },
  system: { icon: Megaphone, tone: "bg-surface-3 text-ink-2", label: "Announcement" },
};

export default function NotificationItem({ notification, onRead, onViewDetails }) {
  const { type, title, message, time, unread, sessionDetails } = notification;
  const { icon: Icon, tone, label } = TYPE_CONFIG[type] || TYPE_CONFIG.system;

  const hasSessionDetails = !!sessionDetails || !!notification.course;
  const isAccepted = type === "accepted";
  const whatsappGroupLink = sessionDetails?.whatsappGroupLink;
  const isGroup = sessionDetails?.type === "group";

  const handleDetailsClick = (e) => {
    e.stopPropagation();
    if (unread && onRead) onRead(notification.id);
    onViewDetails?.(sessionDetails ? { ...notification, ...sessionDetails } : notification);
  };

  return (
    <article
      onClick={() => unread && onRead?.(notification.id)}
      className={`card relative flex gap-4 overflow-hidden p-4 sm:p-5 ${unread ? "cursor-pointer" : "bg-surface-0"}`}
    >
      {unread && <span className="absolute inset-y-0 start-0 w-1 bg-brand" aria-hidden="true" />}

      <span className={`grid size-11 shrink-0 place-items-center rounded-full text-xl ${tone}`}>
        <Icon aria-hidden="true" />
        <span className="sr-only">{label}</span>
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-snug">
            {title}
            {unread && <span className="sr-only"> (unread)</span>}
          </h3>
          <time className="whitespace-nowrap text-xs text-ink-3">{time}</time>
        </div>

        <p className="mt-1 text-ink-2" dangerouslySetInnerHTML={{ __html: message }} />

        {sessionDetails?.place && (
          <p className="chip mt-2.5 gap-1.5">
            <MapPin aria-hidden="true" /> {sessionDetails.place}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {hasSessionDetails && (
            <button type="button" onClick={handleDetailsClick} className="btn btn-outline btn-sm">
              <Info aria-hidden="true" /> View details
            </button>
          )}

          {isAccepted && isGroup && whatsappGroupLink && (
            <a href={formatWhatsAppGroupLink(whatsappGroupLink)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="btn btn-success btn-sm no-underline">
              <MessageCircle aria-hidden="true" /> Join WhatsApp group <ExternalLink aria-hidden="true" className="size-[0.9em]" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}

          {isAccepted && (!isGroup || !whatsappGroupLink) && notification.tutorPhone && (
            <WhatsAppButton
              phone={notification.tutorPhone}
              message={`Hi ${notification.tutorName || "Tutor"}, this is regarding our accepted ${notification.course || "session"} on StudyPair.`}
              label="Message on WhatsApp"
              className="btn btn-success btn-sm no-underline"
            />
          )}

          {unread && onRead && (
            <button type="button" onClick={(e) => { e.stopPropagation(); onRead(notification.id); }} className="btn btn-ghost btn-sm ms-auto">
              <Check aria-hidden="true" /> Mark as read
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
