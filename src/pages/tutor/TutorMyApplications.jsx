import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { ClipboardList, Plus, X, Loader2, ArrowRight, Trash2, CircleAlert, TriangleAlert } from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import FormField from "../../components/FormField";
import StatusPill from "../../components/ui/StatusPill";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { ListSkeleton } from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { getApplications, addApplication, getCourses, updateApplicationStatus, deleteApplication } from "../../lib/store";
import { useAuth } from "../../context/AuthContext";
import { useLoader } from "../../lib/useLoader";

const normalize = (code) => code.trim().toUpperCase();
const loadAll = () => ({ applications: getApplications(), courses: getCourses() });

export default function TutorMyApplications() {
  const { status, data, reload, setData } = useLoader(loadAll);
  const { applications = [], courses = [] } = data ?? {};
  const [showForm, setShowForm] = useState(false);
  const { user } = useAuth();

  const refresh = useCallback(() => setData(loadAll()), [setData]);

  useEffect(() => {
    window.addEventListener("studypair_store_updated", refresh);
    return () => window.removeEventListener("studypair_store_updated", refresh);
  }, [refresh]);

  const handleWithdraw = (id) => {
    deleteApplication(id);
    refresh();
    toast.success("Application withdrawn");
  };

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

  const listedCodes = new Set(courses.map((c) => normalize(c.code)));

  const onSubmit = async (form) => {
    const code = normalize(form.code);
    const duplicate = applications.find((a) => normalize(a.code) === code && (a.status === "pending" || a.status === "approved"));
    if (duplicate) {
      setError("code", {
        type: "manual",
        message: duplicate.status === "pending" ? "You already have a pending application for this course" : "You're already approved to teach this course",
      });
      return;
    }

    await new Promise((r) => setTimeout(r, 700));
    addApplication({
      code,
      title: form.title.trim(),
      justification: form.justification.trim(),
      applicantName: user?.fullName || "Tutor applicant",
    });
    reset();
    setShowForm(false);
    refresh();
    toast.success("Application submitted. An admin will review it soon.");
    // TODO: POST /api/tutor/applications
  };

  return (
    <AppLayout>
      <div className="animate-fade-up">
        <PageHeader
          title="My applications"
          subtitle="Get approved to teach a course, then set up your sessions in My Courses."
          actions={
            <button type="button" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm} aria-controls="apply-form" className="btn btn-primary">
              {showForm ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
              {showForm ? "Cancel" : "Apply to teach a course"}
            </button>
          }
        />

        {showForm && (
          <form id="apply-form" onSubmit={handleSubmit(onSubmit)} noValidate className="card animate-fade-up mb-6 flex max-w-xl flex-col gap-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="code"
                label="Course code"
                placeholder="e.g. MATH 251"
                autoComplete="off"
                autoCapitalize="characters"
                error={errors.code}
                {...register("code", { required: "Course code is required", minLength: { value: 3, message: "Code looks too short" } })}
              />
              <FormField id="title" label="Course title" placeholder="e.g. Linear Algebra" autoComplete="off" error={errors.title} {...register("title", { required: "Course title is required" })} />
            </div>

            <div className="field">
              <label htmlFor="justification" className="field-label">Why are you qualified to teach this course?</label>
              <textarea
                id="justification"
                rows={4}
                placeholder="e.g. I scored an 'A' in this course, understand student stumbling blocks, and have assisted juniors informally."
                className="input resize-y"
                aria-invalid={errors.justification ? "true" : undefined}
                aria-describedby={errors.justification ? "justification-err" : undefined}
                {...register("justification", {
                  required: "Tell us a bit about why you'd be a good tutor",
                  minLength: { value: 10, message: "A bit more detail would help your application" },
                })}
              />
              {errors.justification && (
                <p id="justification-err" role="alert" className="field-error"><CircleAlert aria-hidden="true" className="mt-0.5" />{errors.justification.message}</p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              {isSubmitting ? (<><Loader2 aria-hidden="true" className="animate-spin" /> Submitting...</>) : "Submit application"}
            </button>
          </form>
        )}

        {status === "loading" && <ListSkeleton />}
        {status === "error" && (
          <EmptyState tone="error" icon={TriangleAlert} title="We could not load your applications" action={{ label: "Try again", onClick: reload }} />
        )}

        {status === "ready" &&
          (applications.length > 0 ? (
            <ul className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-3">
              {applications.map((app) => (
                <li key={app.id} className="card grid gap-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-bold">{app.code} · {app.title}</h2>
                      <p className="text-sm text-ink-3">Applied {app.appliedOn}</p>
                    </div>
                    <StatusPill status={app.status} />
                  </div>

                  {app.status === "rejected" && app.reviewNote && <p className="rounded-lg bg-danger-soft p-3 text-sm italic text-ink-2">{app.reviewNote}</p>}

                  <div className="flex flex-wrap items-center gap-2">
                    {app.status === "approved" && !listedCodes.has(normalize(app.code)) && (
                      <Link to="/app/tutor/courses" viewTransition className="btn btn-primary btn-sm no-underline">
                        Set up this course <ArrowRight aria-hidden="true" />
                      </Link>
                    )}
                    {app.status === "pending" && (
                      <button type="button" onClick={() => handleWithdraw(app.id)} className="btn btn-danger btn-sm">
                        <Trash2 aria-hidden="true" /> Withdraw
                      </button>
                    )}
                  </div>

                  {/* DEV ONLY: stands in for the admin review screen */}
                  {import.meta.env.DEV && app.status === "pending" && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-3">
                      <span className="text-sm text-ink-3">Dev only, simulate review:</span>
                      <button type="button" onClick={() => updateApplicationStatus(app.id, "approved")} className="btn btn-secondary btn-sm">Approve</button>
                      <button type="button" onClick={() => updateApplicationStatus(app.id, "rejected", "Rejected during review.")} className="btn btn-secondary btn-sm">Reject</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No applications yet"
              body="Apply to tutor a course you scored high in. Once an admin approves it you can create the course and open slots."
              action={{ label: "Apply to teach a course", onClick: () => setShowForm(true) }}
            />
          ))}
      </div>
    </AppLayout>
  );
}
