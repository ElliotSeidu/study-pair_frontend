import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { Plus, Trash2, Users, History, Loader2, MapPin, Clock, MessageCircle, Globe, Sparkles, BookOpen, CircleAlert, TriangleAlert, ChevronDown, X } from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import FormField from "../../components/FormField";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { ListSkeleton } from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { getCourses, addCourse, deleteCourse, getApplications } from "../../lib/store";
import { formatWhatsAppGroupLink } from "../../lib/whatsapp";
import { useLoader } from "../../lib/useLoader";

const loadAll = () => ({ courses: getCourses(), applications: getApplications() });

function Err({ id, error }) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="field-error">
      <CircleAlert aria-hidden="true" className="mt-0.5" />
      {error.message}
    </p>
  );
}

export default function TutorMyCourses() {
  const { status, data, reload, setData } = useLoader(loadAll);
  const { courses = [], applications = [] } = data ?? {};
  const [showForm, setShowForm] = useState(false);
  const refresh = useCallback(() => setData(loadAll()), [setData]);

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
  } = useForm({ defaultValues: { applicationId: "", format: "in-person", type: "1-on-1", maxSpots: "5" } });

  const selectedFormat = watch("format");
  const selectedType = watch("type");

  // Course creation is only possible from an approved application that is not already listed
  const approvedAvailable = applications.filter(
    (a) => a.status === "approved" && !courses.some((c) => c.code.trim().toUpperCase() === a.code.trim().toUpperCase())
  );

  const onAddCourse = async (form) => {
    const application = applications.find((a) => a.id === form.applicationId);
    if (!application || application.status !== "approved") return;

    await new Promise((r) => setTimeout(r, 400));

    addCourse({
      code: application.code,
      title: application.title,
      description: form.description?.trim() || "Peer tutoring session for this course.",
      format: form.format,
      place: form.format === "in-person" ? form.place?.trim() || "KNUST Campus" : "Virtual Meeting",
      time: form.time?.trim() || "To be arranged",
      type: form.type,
      maxSpots: form.type === "group" ? Number(form.maxSpots) || 5 : 1,
      whatsappGroupLink: form.type === "group" ? formatWhatsAppGroupLink(form.whatsappGroupLink?.trim() || "") : "",
    });
    reset({ applicationId: "", description: "", format: "in-person", place: "", time: "", type: "1-on-1", maxSpots: "5", whatsappGroupLink: "" });
    setShowForm(false);
    refresh();
    toast.success("Course published");
  };

  const handleDelete = (id) => {
    deleteCourse(id);
    refresh();
    toast.info("Course removed");
  };

  return (
    <AppLayout>
      <div className="animate-fade-up">
        <PageHeader
          title="My courses"
          subtitle="Manage the courses you teach, session venues, times and group WhatsApp links."
          actions={
            <button type="button" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm} aria-controls="course-form" className="btn btn-primary">
              {showForm ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
              {showForm ? "Close form" : "Add course to teach"}
            </button>
          }
        />

        {showForm && (
          <div id="course-form" className="card animate-fade-up mb-6 max-w-2xl p-5">
            <h2 className="mb-5 flex items-center gap-2 text-h3 font-bold">
              <Sparkles aria-hidden="true" className="text-brand-ink" /> Configure new course offering
            </h2>

            <form onSubmit={handleSubmit(onAddCourse)} noValidate className="flex flex-col gap-5">
              {approvedAvailable.length > 0 ? (
                <div className="field">
                  <label htmlFor="applicationId" className="field-label">Course</label>
                  <div className="relative">
                    <select id="applicationId" className="input" aria-invalid={errors.applicationId ? "true" : undefined} aria-describedby={errors.applicationId ? "applicationId-err" : undefined}
                      {...register("applicationId", { required: "Select an approved course" })}>
                      <option value="">Select an approved course</option>
                      {approvedAvailable.map((a) => (<option key={a.id} value={a.id}>{a.code} - {a.title}</option>))}
                    </select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-3" />
                  </div>
                  <Err id="applicationId-err" error={errors.applicationId} />
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-line-strong p-4 text-ink-2">
                  No approved courses available to set up.{" "}
                  <Link to="/app/tutor/applications" viewTransition className="font-semibold text-brand-ink underline underline-offset-2">Apply to teach a course</Link>{" "}
                  or wait for a pending application to be approved.
                </p>
              )}

              <div className="field">
                <label htmlFor="description" className="field-label">What will you be teaching in this course?</label>
                <textarea id="description" rows={3} className="input" placeholder="e.g. Fundamental calculus concepts, differentiation rules, integration, and past examination questions."
                  aria-invalid={errors.description ? "true" : undefined} aria-describedby={errors.description ? "description-err" : undefined}
                  {...register("description", { required: "Please describe what the sessions will cover", minLength: { value: 10, message: "Add a brief description of what you'll teach" } })} />
                <Err id="description-err" error={errors.description} />
              </div>

              <fieldset className="field">
                <legend className="field-label mb-1.5">Session format</legend>
                <div className="seg">
                  {[{ key: "in-person", label: "In-person", icon: MapPin }, { key: "virtual", label: "Virtual / online", icon: Globe }].map(({ key, label, icon: Icon }) => (
                    <label key={key}>
                      <input type="radio" value={key} {...register("format")} />
                      <span><Icon aria-hidden="true" />{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                {selectedFormat === "in-person" ? (
                  <FormField id="place" label="Place / venue" icon={MapPin} autoComplete="off" placeholder="e.g. Library Wing B, Room 402" error={errors.place}
                    {...register("place", { required: "Please specify the venue/place for in-person sessions" })} />
                ) : (
                  <FormField id="place" label="Meeting platform" icon={Globe} autoComplete="off" placeholder="e.g. Google Meet / Zoom" error={errors.place}
                    {...register("place", { required: "Specify platform (e.g. Google Meet)" })} />
                )}
                <FormField id="time" label="Time & schedule" icon={Clock} autoComplete="off" placeholder="e.g. Fridays, 3:00 PM - 5:00 PM" error={errors.time}
                  {...register("time", { required: "Please specify your regular teaching time/slot" })} />
              </div>

              <fieldset className="field">
                <legend className="field-label mb-1.5">Session type</legend>
                <div className="seg">
                  {[{ key: "1-on-1", label: "1-on-1" }, { key: "group", label: "Group" }].map(({ key, label }) => (
                    <label key={key}>
                      <input type="radio" value={key} {...register("type")} />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {selectedType === "group" && (
                <div className="animate-fade-up space-y-4 rounded-xl border border-line bg-brand-soft p-4">
                  <p className="flex items-center gap-2 font-semibold text-brand-ink"><Users aria-hidden="true" /> Group session settings</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField id="maxSpots" type="number" inputMode="numeric" label="Maximum students" placeholder="e.g. 6" error={errors.maxSpots}
                      {...register("maxSpots", { required: "Set group size limit", min: { value: 2, message: "Min 2 students for a group" } })} />
                    <FormField id="whatsappGroupLink" label="WhatsApp group invite link" icon={MessageCircle} type="url" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck="false"
                      placeholder="https://chat.whatsapp.com/..." error={errors.whatsappGroupLink}
                      hint="Accepted students get a button to join this group."
                      {...register("whatsappGroupLink", {
                        required: "Provide a WhatsApp group link for the group",
                        pattern: { value: /^(https?:\/\/)?(chat\.whatsapp\.com\/)?[A-Za-z0-9_-]+(\?.*)?$/, message: "Enter a valid WhatsApp group link (e.g. https://chat.whatsapp.com/...)" },
                      })} />
                  </div>
                </div>
              )}

              <button type="submit" disabled={isSubmitting || approvedAvailable.length === 0} className="btn btn-primary">
                {isSubmitting ? (<><Loader2 aria-hidden="true" className="animate-spin" /> Saving course...</>) : (<><Plus aria-hidden="true" /> Publish course</>)}
              </button>
            </form>
          </div>
        )}

        {status === "loading" && <ListSkeleton rows={2} />}
        {status === "error" && <EmptyState tone="error" icon={TriangleAlert} title="We could not load your courses" action={{ label: "Try again", onClick: reload }} />}

        {status === "ready" &&
          (courses.length > 0 ? (
            <ul className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,22rem),1fr))]">
              {courses.map((course) => {
                const isGroup = course.type === "group";
                const isVirtual = course.format === "virtual";
                return (
                  <li key={course.id} className="card flex flex-col justify-between gap-4 p-5">
                    <div>
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="pill pill-accepted">Active</span>
                          <span className="pill pill-neutral">{isGroup ? `Group (max ${course.maxSpots || 5})` : "1-on-1"}</span>
                          <span className="pill pill-brand">{isVirtual ? "Virtual" : "In-person"}</span>
                        </div>
                        <button type="button" onClick={() => handleDelete(course.id)} aria-label={`Delete ${course.code}`} className="btn btn-ghost btn-icon -me-2 -mt-2 text-danger">
                          <Trash2 aria-hidden="true" />
                        </button>
                      </div>

                      <h2 className="text-h3 font-bold">{course.code}</h2>
                      {course.title && <p className="font-semibold text-brand-ink">{course.title}</p>}
                      <p className="mt-2 text-ink-2">{course.description}</p>

                      <div className="card-inset mt-4 space-y-2 p-3.5 text-sm">
                        <p className="flex items-center gap-2 font-semibold"><Clock aria-hidden="true" className="text-brand-ink" /> {course.time || "Schedule by appointment"}</p>
                        <p className="flex items-center gap-2 text-ink-2"><MapPin aria-hidden="true" /> {isVirtual ? "Virtual session" : course.place || "KNUST Campus"}</p>
                        {isGroup && course.whatsappGroupLink && (
                          <p className="flex items-center gap-2 border-t border-line pt-2 text-success"><MessageCircle aria-hidden="true" /><span className="truncate">{course.whatsappGroupLink}</span></p>
                        )}
                      </div>
                    </div>

                    <p className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm text-ink-2">
                      <span className="flex items-center gap-1.5"><Users aria-hidden="true" /> {course.students || 0} students</span>
                      <span className="flex items-center gap-1.5"><History aria-hidden="true" /> {course.sessions || 0} sessions</span>
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No courses listed yet"
              body={approvedAvailable.length > 0 ? "You have an approved application. Set it up as your first tutoring course." : "Courses are created from an approved application. Apply to teach a course first."}
              action={approvedAvailable.length > 0 ? { label: "Add course to teach", onClick: () => setShowForm(true) } : { label: "Go to applications", to: "/app/tutor/applications" }}
            />
          ))}
      </div>
    </AppLayout>
  );
}
