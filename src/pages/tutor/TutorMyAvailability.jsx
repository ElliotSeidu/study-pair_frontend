import { useEffect, useCallback } from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Plus, Trash2, Clock, Users, X, Loader2, CalendarClock, CircleAlert, TriangleAlert, ChevronDown } from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { ListSkeleton } from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { getAvailability, addAvailabilitySlot, deleteAvailabilitySlot } from "../../lib/store";
import { useLoader } from "../../lib/useLoader";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const loadSlots = () => getAvailability();

function Err({ id, error }) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="field-error">
      <CircleAlert aria-hidden="true" className="mt-0.5" />
      {error.message}
    </p>
  );
}

export default function TutorMyAvailability() {
  const { status, data: slots = [], reload, setData } = useLoader(loadSlots);
  const [showForm, setShowForm] = useState(false);
  const refresh = useCallback(() => setData(getAvailability()), [setData]);

  useEffect(() => {
    window.addEventListener("studypair_store_updated", refresh);
    return () => window.removeEventListener("studypair_store_updated", refresh);
  }, [refresh]);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { type: "1-on-1", day: DAYS[0] } });

  const type = watch("type");

  const onAddSlot = async (data) => {
    await new Promise((r) => setTimeout(r, 400));
    addAvailabilitySlot({
      day: data.day,
      start: data.start.trim(),
      end: data.end.trim(),
      type: data.type,
      maxSpots: data.type === "group" ? Number(data.maxSpots) : undefined,
    });
    reset();
    setShowForm(false);
    refresh();
    toast.success("Availability slot saved");
  };

  const handleDelete = (id) => {
    deleteAvailabilitySlot(id);
    refresh();
    toast.info("Slot removed");
  };

  const sortedSlots = [...slots].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day));

  return (
    <AppLayout>
      <div className="animate-fade-up">
        <PageHeader
          title="My availability"
          subtitle="Tell students when you are free to tutor."
          actions={
            <button type="button" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm} aria-controls="slot-form" className="btn btn-primary">
              {showForm ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
              {showForm ? "Cancel" : "Add slot"}
            </button>
          }
        />

        {showForm && (
          <form id="slot-form" onSubmit={handleSubmit(onAddSlot)} noValidate className="card animate-fade-up mb-6 flex max-w-xl flex-col gap-4 p-5">
            <div className="field">
              <label htmlFor="slot-day" className="field-label">Day</label>
              <div className="relative">
                <select id="slot-day" className="input" {...register("day", { required: true })}>
                  {DAYS.map((d) => (<option key={d} value={d}>{d}</option>))}
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-3" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="field">
                <label htmlFor="slot-start" className="field-label">Start time</label>
                <input id="slot-start" placeholder="e.g. 10:00 AM" autoComplete="off" className="input" aria-invalid={errors.start ? "true" : undefined} aria-describedby={errors.start ? "slot-start-err" : undefined} {...register("start", { required: "Required" })} />
                <Err id="slot-start-err" error={errors.start} />
              </div>
              <div className="field">
                <label htmlFor="slot-end" className="field-label">End time</label>
                <input id="slot-end" placeholder="e.g. 12:00 PM" autoComplete="off" className="input" aria-invalid={errors.end ? "true" : undefined} aria-describedby={errors.end ? "slot-end-err" : undefined} {...register("end", { required: "Required" })} />
                <Err id="slot-end-err" error={errors.end} />
              </div>
            </div>

            <fieldset className="field">
              <legend className="field-label mb-1.5">Session type</legend>
              <div className="seg">
                {["1-on-1", "group"].map((t) => (
                  <label key={t}>
                    <input type="radio" value={t} {...register("type")} />
                    <span className="capitalize">{t}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {type === "group" && (
              <div className="field animate-fade-up">
                <label htmlFor="slot-max" className="field-label">Max spots</label>
                <input id="slot-max" type="number" inputMode="numeric" min={2} placeholder="e.g. 5" className="input" aria-invalid={errors.maxSpots ? "true" : undefined} aria-describedby={errors.maxSpots ? "slot-max-err" : undefined}
                  {...register("maxSpots", { required: "Set a max group size", min: { value: 2, message: "Must be at least 2" } })} />
                <Err id="slot-max-err" error={errors.maxSpots} />
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              {isSubmitting ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Plus aria-hidden="true" />}
              Save slot
            </button>
          </form>
        )}

        {status === "loading" && <ListSkeleton rows={2} />}
        {status === "error" && <EmptyState tone="error" icon={TriangleAlert} title="We could not load your availability" action={{ label: "Try again", onClick: reload }} />}

        {status === "ready" &&
          (sortedSlots.length > 0 ? (
            <ul className="grid max-w-xl grid-cols-[minmax(0,1fr)] gap-3">
              {sortedSlots.map((slot) => (
                <li key={slot.id} className="card flex items-start justify-between gap-3 p-4 sm:p-5">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold">{slot.day}</h2>
                    <p className="mt-1 flex items-center gap-2 text-ink-2"><Clock aria-hidden="true" /> {slot.start} – {slot.end}</p>
                    <p className="mt-3 flex flex-wrap items-center gap-2">
                      <span className={`pill capitalize ${slot.type === "group" ? "pill-brand" : "pill-neutral"}`}>{slot.type}</span>
                      {slot.type === "group" && (
                        <span className="flex items-center gap-1.5 text-sm text-ink-2"><Users aria-hidden="true" /> {slot.maxSpots} spots max</span>
                      )}
                    </p>
                  </div>
                  <button type="button" onClick={() => handleDelete(slot.id)} className="btn btn-ghost btn-icon text-danger" aria-label={`Delete ${slot.day} ${slot.start} slot`}>
                    <Trash2 aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CalendarClock} title="No availability yet" body="Add the times you are free so students can request sessions with you." action={{ label: "Add your first slot", onClick: () => setShowForm(true) }} />
          ))}
      </div>
    </AppLayout>
  );
}
