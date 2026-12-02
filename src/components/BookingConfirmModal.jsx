import { Link } from "react-router-dom";
import { Hourglass, CheckCircle2, BookOpen, CalendarDays, Clock, ArrowRight } from "lucide-react";
import Dialog from "./ui/Dialog";

export default function BookingConfirmModal({ booking, onClose }) {
  if (!booking) return null;
  const { type, course, day, time } = booking; // type: "1-on-1" | "group"
  const isGroup = type === "group";

  return (
    <Dialog title={isGroup ? "You're in!" : "Request sent"} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ${isGroup ? "bg-success-soft text-success" : "bg-warn-soft text-warn"}`}>
            {isGroup ? <CheckCircle2 aria-hidden="true" /> : <Hourglass aria-hidden="true" />}
          </span>
          <p className="text-ink-2">
            {isGroup
              ? "Your request to join the group session has been confirmed."
              : "Awaiting tutor approval for your 1-on-1 session. We'll notify you once they respond."}
          </p>
        </div>

        {isGroup && (
          <dl className="grid gap-2">
            <DetailRow icon={BookOpen} label="Course" value={course} />
            <DetailRow icon={CalendarDays} label="Day" value={day} />
            <DetailRow icon={Clock} label="Time" value={time} />
          </dl>
        )}

        <Link to="/app/my-requests" viewTransition onClick={onClose} className="btn btn-primary btn-block no-underline">
          View my requests <ArrowRight aria-hidden="true" />
        </Link>
        <button type="button" onClick={onClose} className="btn btn-ghost btn-block">
          {isGroup ? "Close" : "Keep browsing"}
        </button>
      </div>
    </Dialog>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="card-inset flex items-center gap-3 p-3">
      <Icon aria-hidden="true" className="text-brand-ink" />
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-ink-3">{label}</dt>
        <dd className="font-semibold">{value}</dd>
      </div>
    </div>
  );
}
