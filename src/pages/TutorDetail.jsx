import { useCallback, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Share2, Star, Users, Check, CalendarX, UserX, CalendarDays } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";
import BookingConfirmModal from "../components/BookingConfirmModal";
import Avatar from "../components/ui/Avatar";
import EmptyState from "../components/ui/EmptyState";
import { Toaster, toast } from "../components/ui/Toast";
import { addRequest } from "../lib/store";
import { api } from "../lib/api";
import { useLoader } from "../lib/useLoader";
import { Skeleton } from "../components/ui/Skeleton";

export default function TutorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const load = useCallback(() => api.get(`/tutors/${id}/`), [id]);
  const { status, data: tutor, error, reload } = useLoader(load);
  const [requestedSlots, setRequestedSlots] = useState(new Set());
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (status === "loading") {
    return (
      <main id="main" className="mx-auto max-w-3xl space-y-4 p-4 pt-20" role="status" aria-live="polite">
        <span className="sr-only">Loading tutor</span>
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </main>
    );
  }

  if (status === "error" || !tutor) {
    const missing = error?.status === 404 || error?.status === 400;
    return (
      <main id="main" className="grid min-h-dvh place-items-center p-4">
        <EmptyState
          icon={UserX}
          tone={missing ? "neutral" : "error"}
          title={missing ? "Tutor not found" : "We could not load this tutor"}
          body={missing ? "This tutor may have been removed or the link is out of date." : "Check your connection and try again."}
          action={missing ? { label: "Back to browse", to: "/app/tutors" } : { label: "Try again", onClick: reload }}
        />
      </main>
    );
  }

  const course = tutor.tags[0] || tutor.program;

  // Optimistic: the slot flips to "Requested" immediately; if the server refuses, it flips back.
  const handleBook = async (day, slot) => {
    setRequestedSlots((prev) => new Set(prev).add(slot.id));
    setConfirmedBooking({ type: slot.type, course, day, time: slot.time });
    try {
      await addRequest({ slotId: slot.id });
    } catch (err) {
      setRequestedSlots((prev) => {
        const next = new Set(prev);
        next.delete(slot.id);
        return next;
      });
      setConfirmedBooking(null);
      toast.error(err.message || "We could not send your request.");
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${tutor.name} - StudyPair Tutor`,
          text: `Check out ${tutor.name}'s peer tutoring sessions on StudyPair KNUST:`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Link copied to clipboard");
      }
    } catch {
      /* share sheet dismissed */
    }
  };

  // First bookable slot powers the sticky action bar (same action as tapping that slot).
  let next = null;
  for (const { day, slots } of tutor.availability) {
    const slot = slots.find((s) => s.state !== "full" && !requestedSlots.has(s.id));
    if (slot) {
      next = { day, slot };
      break;
    }
  }

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only-focusable btn btn-primary fixed start-3 top-3 z-[70]">Skip to content</a>
      <div className="scroll-progress" aria-hidden="true" />

      <header className="app-header">
        <button type="button" onClick={() => navigate(-1)} aria-label="Go back" className="btn btn-ghost btn-icon">
          <ArrowLeft aria-hidden="true" />
        </button>
        <p className="header-title min-w-0 flex-1 truncate font-display text-lg font-bold">{tutor.name}</p>
        <div className="ms-auto flex items-center gap-1">
          <ThemeToggle />
          <button type="button" onClick={handleShare} aria-label="Share tutor profile" className="btn btn-ghost btn-icon">
            <Share2 aria-hidden="true" />
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 outline-none md:px-8">
        <section className="card animate-fade-up flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-6" aria-labelledby="tutor-name">
          <Avatar name={tutor.name} color={tutor.avatarColor} size="lg" style={{ viewTransitionName: "tutor-avatar" }} />
          <div className="min-w-0 flex-1">
            <h1 id="tutor-name" className="text-h1 font-bold">{tutor.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
              <span>{tutor.year}</span>
              {tutor.rating != null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <Star aria-hidden="true" className="fill-current text-warn" /> <span className="tnum">{tutor.rating}</span>
                  </span>
                  <span className="tnum">({tutor.reviewCount} reviews)</span>
                </>
              )}
            </p>
            <p className="mt-4 max-w-[62ch] text-ink-2">{tutor.bio}</p>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Courses taught">
              {tutor.tags.map((tag) => (
                <li key={tag} className="pill pill-brand">{tag}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-8 animate-fade-up" aria-labelledby="avail-title" style={{ animationDelay: "80ms" }}>
          <h2 id="avail-title" className="text-h2 font-bold">Weekly availability</h2>
          <p className="mt-1 text-ink-2">Pick a slot to send a request. Your tutor confirms it, and you will be notified.</p>

          {tutor.availability.length === 0 ? (
            <EmptyState className="mt-4" icon={CalendarX} title="No slots yet" body="This tutor has not published availability. Check again soon or browse other tutors." action={{ label: "Browse tutors", to: "/app/tutors" }} />
          ) : (
            <div className="mt-5 space-y-6">
              {tutor.availability.map(({ day, slots }) => (
                <div key={day}>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-ink-2">
                    <CalendarDays aria-hidden="true" className="text-brand-ink" />
                    {day}
                  </h3>
                  <ul className="space-y-2.5">
                    {slots.map((slot) => {
                      const isFull = slot.state === "full";
                      const isRequested = requestedSlots.has(slot.id);
                      const isGroup = slot.type === "group";
                      const pct = isGroup && slot.spotsTotal ? Math.round((slot.spotsFilled / slot.spotsTotal) * 100) : 0;
                      return (
                        <li key={slot.id} className={`card flex flex-wrap items-center justify-between gap-3 p-4 ${isFull ? "border-dashed bg-surface-2" : ""}`}>
                          <div className="min-w-0">
                            <p className="font-display text-xl font-bold leading-tight">{slot.time}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <span className={`pill ${isFull ? "pill-neutral" : "pill-brand"}`}>{isGroup ? "Group session" : "1-on-1"}</span>
                              {isGroup && !isFull && (
                                <span className="flex items-center gap-2 text-sm text-ink-2">
                                  <Users aria-hidden="true" />
                                  {slot.spotsFilled}/{slot.spotsTotal} spots filled
                                  <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-surface-3 sm:block" aria-hidden="true">
                                    <span className="block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>

                          {isFull ? (
                            <span className="pill pill-neutral">Full</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleBook(day, slot)}
                              disabled={isRequested}
                              aria-label={`${isRequested ? "Requested" : isGroup ? "Join group" : "Book slot"}: ${day} at ${slot.time}`}
                              className={`btn ${isRequested ? "btn-success" : "btn-primary"} min-w-32`}
                            >
                              {isRequested ? (
                                <><Check aria-hidden="true" /> Requested</>
                              ) : isGroup ? (
                                "Join group"
                              ) : (
                                "Book slot"
                              )}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface-0/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          {next ? (
            <>
              <p className="min-w-0 text-sm">
                <span className="block text-ink-3">Next open slot</span>
                <span className="block truncate font-bold">{next.day}, {next.slot.time}</span>
              </p>
              <button type="button" className="btn btn-primary shrink-0" onClick={() => handleBook(next.day, next.slot)}>
                {next.slot.type === "group" ? "Join group" : "Book now"}
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-ink-2">{requestedSlots.size ? "Request sent. Track it in My Requests." : "No open slots right now."}</p>
              <Link to="/app/my-requests" viewTransition className="btn btn-secondary shrink-0 no-underline">My requests</Link>
            </>
          )}
        </div>
      </div>

      <BookingConfirmModal booking={confirmedBooking} onClose={() => setConfirmedBooking(null)} />
      <Toaster />
    </div>
  );
}
