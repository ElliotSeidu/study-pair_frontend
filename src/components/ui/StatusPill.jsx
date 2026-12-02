import { Hourglass, CheckCircle2, XCircle, CircleDot } from "lucide-react";

const MAP = {
  pending: { cls: "pill-pending", label: "Pending", Icon: Hourglass },
  confirmed: { cls: "pill-accepted", label: "Accepted", Icon: CheckCircle2 },
  accepted: { cls: "pill-accepted", label: "Accepted", Icon: CheckCircle2 },
  approved: { cls: "pill-accepted", label: "Approved", Icon: CheckCircle2 },
  rejected: { cls: "pill-declined", label: "Declined", Icon: XCircle },
  declined: { cls: "pill-declined", label: "Declined", Icon: XCircle },
  cancelled: { cls: "pill-neutral", label: "Cancelled", Icon: XCircle },
  completed: { cls: "pill-neutral", label: "Completed", Icon: CheckCircle2 },
};

/** Status is conveyed by icon + text, never colour alone. */
export default function StatusPill({ status, label }) {
  const s = MAP[status] ?? { cls: "pill-neutral", label: status, Icon: CircleDot };
  const Icon = s.Icon;
  return (
    <span className={`pill ${s.cls}`}>
      <Icon aria-hidden="true" className="size-[1.05em]" />
      {label ?? s.label}
    </span>
  );
}
