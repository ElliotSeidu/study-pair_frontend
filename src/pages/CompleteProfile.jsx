import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Phone, BookOpen, GraduationCap, ArrowRight, Loader2, CircleAlert } from "lucide-react";
import FormField from "../components/FormField";
import ThemeToggle from "../components/ThemeToggle";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";

const LEVELS = ["100", "200", "300", "400"];

export default function CompleteProfile() {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ mode: "onBlur", defaultValues: { level: "100" } });

  const onSubmit = async (data) => {
    await updateProfile(data);
    navigate("/app/tutors");
  };

  return (
    <main id="main" className="relative grid min-h-dvh place-items-center px-4 py-12">
      <div className="absolute end-3 top-3"><ThemeToggle /></div>

      <div className="card animate-fade-up w-full max-w-lg p-6 sm:p-8">
        <div className="mb-6"><Logo size="sm" /></div>
        <h1 className="text-h1 font-extrabold">Almost there, {user?.fullName?.split(" ")[0]}!</h1>
        <p className="mt-2 text-ink-2">Just a few more details to match you with the right tutors.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-5" noValidate>
          <FormField id="phone" type="tel" inputMode="tel" autoComplete="tel-national" label="Phone number" icon={Phone} placeholder="024 XXX XXXX" error={errors.phone} maxLength={10}
            hint="Used for WhatsApp once a request is accepted."
            {...register("phone", { required: "Phone number is required", pattern: { value: /^0\d{2}[\s-]?\d{3}[\s-]?\d{4}$/, message: "Enter a valid Ghanaian number, e.g. 024 123 4567" } })} />

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="course" label="Course / program" icon={BookOpen} autoComplete="off" placeholder="e.g. BSc Computer Science" error={errors.course}
              {...register("course", { required: "Course/Program is required", minLength: { value: 3, message: "That course name looks too short" } })} />

            <div className="field">
              <span className="field-label" id="school-label">School</span>
              <p className="input flex items-center gap-2 bg-surface-3 text-ink-2" aria-labelledby="school-label">
                <GraduationCap aria-hidden="true" className="text-brand-ink" /> KNUST
              </p>
            </div>
          </div>

          <fieldset className="field">
            <legend className="field-label mb-1.5">Year / level</legend>
            <div className="seg">
              {LEVELS.map((lvl) => (
                <label key={lvl}>
                  <input type="radio" value={lvl} {...register("level", { required: "Select your year/level" })} />
                  <span>{lvl}</span>
                </label>
              ))}
            </div>
            {errors.level && <p role="alert" className="field-error"><CircleAlert aria-hidden="true" className="mt-0.5" />{errors.level.message}</p>}
          </fieldset>

          <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-block">
            {isSubmitting ? (<><Loader2 aria-hidden="true" className="animate-spin" /> Saving...</>) : (<>Save &amp; continue <ArrowRight aria-hidden="true" /></>)}
          </button>
        </form>
      </div>
    </main>
  );
}
