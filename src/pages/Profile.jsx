import { useState } from "react";
import { useForm } from "react-hook-form";
import { User, Phone, BookOpen, LogOut, Save, Loader2, Mail, ShieldCheck } from "lucide-react";
import AppLayout from "../components/layout/AppLayout";
import FormField from "../components/FormField";
import SignOutConfirmModal from "../components/SignOutConfirmModal";
import Avatar from "../components/ui/Avatar";
import PageHeader from "../components/ui/PageHeader";
import { toast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import { useTutorMode } from "../context/TutorModeContext";

const LEVELS = ["100", "200", "300", "400"];

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const { isTutorMode } = useTutorMode();
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || "",
      phone: user?.phone || "",
      course: user?.course || "",
      level: user?.level || "100",
    },
  });

  const actualEmail = user?.email || "student@st.knust.edu.gh";

  const onSubmit = async (data) => {
    try {
      await updateProfile(data);
      reset(data);
      toast.success("Profile updated");
    } catch {
      toast.error("We could not save your profile. Please try again.");
    }
  };

  const handleConfirmSignOut = () => {
    setShowSignOutConfirm(false);
    logout(); // logout() navigates to /sign-in
  };

  return (
    <AppLayout>
      <div className="animate-fade-up">
        <PageHeader title="Profile" />

        <div className="max-w-xl">
          <div className="card mb-4 flex items-center gap-4 p-4 sm:p-5">
            <Avatar name={user?.fullName || "User"} color={isTutorMode ? "#6d3fd1" : "#0E7490"} />
            <div className="min-w-0">
              <p className="truncate text-lg font-bold">{user?.fullName || "StudyPair User"}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2">
                <span className="pill pill-brand"><ShieldCheck aria-hidden="true" /> {isTutorMode ? "Tutor" : "Student"}</span>
                <span className="text-sm text-ink-3">KNUST verified</span>
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="card flex flex-col gap-5 p-4 sm:p-5">
            <FormField id="fullName" label="Full name" icon={User} autoComplete="name" error={errors.fullName}
              {...register("fullName", { required: "Full name is required", minLength: { value: 2, message: "That name looks too short" } })} />

            <div className="field">
              <span className="field-label" id="email-label">{isTutorMode ? "Tutor email" : "Student email"}</span>
              <p className="input flex items-center gap-2 bg-surface-3 text-ink-2" aria-labelledby="email-label">
                <Mail aria-hidden="true" className="text-ink-3" />
                <span className="truncate font-medium">{actualEmail}</span>
              </p>
              <p className="field-hint">Your authenticated KNUST email address cannot be changed.</p>
            </div>

            <FormField id="phone" type="tel" inputMode="tel" autoComplete="tel-national" label="Phone number (WhatsApp active)" icon={Phone} placeholder="024 XXX XXXX" maxLength={10} error={errors.phone}
              {...register("phone", { required: "Phone number is required", pattern: { value: /^0\d{2}[\s-]?\d{3}[\s-]?\d{4}$/, message: "Enter a valid Ghanaian number, e.g. 024 123 4567" } })} />

            <FormField id="course" label="Program of study" icon={BookOpen} autoComplete="off" error={errors.course}
              {...register("course", { required: "Program of study is required", minLength: { value: 3, message: "Program name looks too short" } })} />

            <fieldset className="field">
              <legend className="field-label mb-1.5">Academic year / level</legend>
              <div className="seg">
                {LEVELS.map((lvl) => (
                  <label key={lvl}>
                    <input type="radio" value={lvl} {...register("level")} />
                    <span>{lvl}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button type="submit" disabled={isSubmitting || !isDirty} className="btn btn-primary">
              {isSubmitting ? (<><Loader2 aria-hidden="true" className="animate-spin" /> Saving...</>) : (<><Save aria-hidden="true" /> Save changes</>)}
            </button>
          </form>

          <button type="button" onClick={() => setShowSignOutConfirm(true)} className="btn btn-danger btn-block mt-4">
            <LogOut aria-hidden="true" /> Sign out
          </button>
        </div>
      </div>

      <SignOutConfirmModal isOpen={showSignOutConfirm} onClose={() => setShowSignOutConfirm(false)} onConfirm={handleConfirmSignOut} />
    </AppLayout>
  );
}
