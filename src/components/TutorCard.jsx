import { Link, useViewTransitionState } from "react-router-dom";
import { Star, CalendarCheck, Clock, CalendarX, ArrowRight } from "lucide-react";
import Avatar from "./ui/Avatar";

const SLOT_ICON = { open: CalendarCheck, limited: Clock, full: CalendarX };
const SLOT_TONE = { open: "text-success", limited: "text-warn", full: "text-ink-3" };

/**
 * Tutor card. The wrapper is a size container so the layout reacts to the slot
 * it is placed in (grid column, list, sidebar) rather than the viewport.
 */
export default function TutorCard({ tutor }) {
  const { id, name, program, level, rating, tags, avatarColor, slotsLabel, slotsState } = tutor;
  const to = `/app/tutors/${id}`;
  const morphing = useViewTransitionState(to); // avatar morphs into the detail header
  const SlotIcon = SLOT_ICON[slotsState] ?? CalendarCheck;
  const full = slotsState === "full";

  return (
    <div className="tutor-slot">
      <article className="card tutor-card">
        <div className="tc-head">
          <Avatar name={name} color={avatarColor} style={morphing ? { viewTransitionName: "tutor-avatar" } : undefined} />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold leading-tight">
              <Link to={to} viewTransition className="no-underline hover:underline">{name}</Link>
            </h2>
            <p className="truncate text-sm text-ink-2">{program} · Level {level}</p>
            {rating != null && (
              <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold">
                <Star aria-hidden="true" className="fill-current text-warn" />
                <span className="tnum">{rating}</span>
                <span className="sr-only"> out of 5 rating</span>
              </p>
            )}
          </div>
        </div>

        <ul className="tc-tags" aria-label="Courses">
          {tags.map((tag) => (
            <li key={tag} className="chip">{tag}</li>
          ))}
        </ul>

        <div className="tc-foot">
          <p className={`flex items-center gap-1.5 text-sm font-semibold ${SLOT_TONE[slotsState] ?? "text-ink-2"}`}>
            <SlotIcon aria-hidden="true" />
            {slotsLabel}
          </p>
          <Link to={to} viewTransition className={`btn btn-sm no-underline ${full ? "btn-outline" : "btn-primary"}`}>
            {full ? "Join waitlist" : "View tutor"}
            <ArrowRight aria-hidden="true" />
            <span className="sr-only">: {name}</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
