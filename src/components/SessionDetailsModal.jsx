import { MapPin, Clock, Users, User, MessageCircle, ExternalLink, BookOpen, Hourglass, Laptop } from "lucide-react";
import Dialog from "./ui/Dialog";
import WhatsAppButton from "./WhatsAppButton";
import { formatWhatsAppGroupLink } from "../lib/whatsapp";

export default function SessionDetailsModal({ session, isOpen, onClose }) {
  if (!isOpen || !session) return null;

  const {
    course, tutorName, tutorPhone, when, time, place, location,
    format = "in-person", type = "1-on-1", topic, description, message, whatsappGroupLink, status,
  } = session;

  const sessionTopic = topic || description || message || "Peer tutoring and course revision session.";
  const sessionVenue = place || location || (format === "virtual" ? "Online virtual session" : "KNUST campus");
  const sessionTime = when || time || "Time to be confirmed with tutor";
  const isGroup = type === "group";
  const isAccepted = status === "accepted" || status === "confirmed";
  const VenueIcon = format === "virtual" ? Laptop : MapPin;

  return (
    <Dialog title={course} onClose={onClose}>
      <div className="space-y-4">
        <div className="card-inset p-4">
          <p className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-3">
            <BookOpen aria-hidden="true" className="text-brand-ink" /> What this session is about
          </p>
          <p>{sessionTopic}</p>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <Fact icon={Clock} label="Schedule" value={sessionTime} />
          <Fact icon={VenueIcon} label="Venue" value={format === "virtual" ? "Virtual meeting" : sessionVenue} />
          <Fact icon={isGroup ? Users : User} label="Session type" value={isGroup ? "Group tutoring session" : "1-on-1 tutoring session"} />
          {tutorName && <Fact icon={User} label="Tutor" value={tutorName} />}
        </dl>

        {isGroup && whatsappGroupLink && isAccepted && (
          <div className="rounded-xl border border-line bg-success-soft p-4">
            <h3 className="font-bold text-success">WhatsApp study group available</h3>
            <p className="mt-1 text-sm text-ink-2">Your request has been accepted. Join the tutor's study group to get updates.</p>
          </div>
        )}

        {status === "pending" && (
          <p className="flex items-start gap-2 rounded-xl bg-warn-soft p-3.5 text-sm text-warn">
            <Hourglass aria-hidden="true" className="mt-0.5" />
            This request is awaiting tutor acceptance. Messaging and group links unlock once the tutor accepts.
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="btn btn-secondary">Close</button>
          {isAccepted && !isGroup && tutorPhone && (
            <WhatsAppButton phone={tutorPhone} message={`Hi ${tutorName || "Tutor"}, this is regarding our accepted ${course} session on StudyPair.`} label="Message on WhatsApp" className="btn btn-success no-underline" />
          )}
          {isAccepted && isGroup && whatsappGroupLink && (
            <a href={formatWhatsAppGroupLink(whatsappGroupLink)} target="_blank" rel="noopener noreferrer" className="btn btn-success no-underline">
              <MessageCircle aria-hidden="true" /> Join WhatsApp group <ExternalLink aria-hidden="true" className="size-[0.9em]" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="card-inset p-3.5">
      <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-3">
        <Icon aria-hidden="true" /> {label}
      </dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );
}
