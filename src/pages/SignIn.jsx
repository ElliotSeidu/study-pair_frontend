import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { Mail, User, IdCard, ArrowRight, Loader2, BookOpenCheck, Users, ShieldCheck } from "lucide-react";
import Logo from "../components/Logo";
import FormField from "../components/FormField";
import PasswordField from "../components/PasswordField";
import ThemeToggle from "../components/ThemeToggle";
import Dialog from "../components/ui/Dialog";
import { useAuth } from "../context/AuthContext";
import { useTutorMode } from "../context/TutorModeContext";

const KNUST_EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@(st\.knust\.edu\.gh|studypair\.knust\.edu\.gh)$/i;

export default function SignIn() {
  const [activeTab, setActiveTab] = useState("signin");
  const [forgotOpen, setForgotOpen] = useState(false);
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const { switchToTutorMode, switchToStudentMode } = useTutorMode();

  const signInForm = useForm({ mode: "onBlur" });
  const signUpForm = useForm({ mode: "onBlur" });

  const onSignIn = async (data) => {
    try {
      const loggedInUser = await login(data);
      if (loggedInUser?.role === "admin" || loggedInUser?.email?.startsWith("admin@")) {
        navigate("/app/admin");
      } else if (loggedInUser?.role === "tutor") {
        switchToTutorMode();
      } else {
        switchToStudentMode();
      }
    } catch (err) {
      signInForm.setError(err.field || "email", { type: "manual", message: err.message });
    }
  };

  const onSignUp = async (data) => {
    try {
      await signup(data);
      navigate("/app/complete-profile");
    } catch (err) {
      signUpForm.setError(err.field || "email", { type: "manual", message: err.message });
    }
  };

  const fillDemoData = () => {
    signUpForm.setValue("fullName", "Kofi Mensah", { shouldValidate: true });
    signUpForm.setValue("email", `test${Date.now()}@st.knust.edu.gh`, { shouldValidate: true });
    signUpForm.setValue("referenceId", String(1000000 + Math.floor(Math.random() * 8999999)), { shouldValidate: true });
    signUpForm.setValue("password", "Password123", { shouldValidate: true });
    signUpForm.setValue("confirmPassword", "Password123", { shouldValidate: true });
  };

  const fillDemoAccount = (email, password) => {
    signInForm.setValue("email", email, { shouldValidate: true });
    signInForm.setValue("password", password, { shouldValidate: true });
  };

  const isSignIn = activeTab === "signin";

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      {/* Brand panel (desktop only) */}
      <aside className="relative hidden overflow-hidden border-e border-line bg-surface-1 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -start-24 top-1/3 size-96 rounded-full bg-brand-soft blur-3xl" aria-hidden="true" />
        <Logo />
        <div className="relative max-w-xl">
          <p className="text-display font-extrabold">
            Study together. <span className="text-brand-ink">Pass together.</span>
          </p>
          <p className="mt-5 max-w-[46ch] text-lg text-ink-2">
            Find a KNUST peer tutor for the course you are stuck on, request a session in two taps, and keep every request in one place.
          </p>
          <ul className="mt-8 grid gap-4 text-ink-2">
            {[
              [BookOpenCheck, "Tutors who passed the course you are taking"],
              [Users, "1-on-1 or group sessions on campus"],
              [ShieldCheck, "Verified by the StudyPair admin team"],
            ].map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand-ink">
                  <Icon aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-ink-3">Made for KNUST students.</p>
      </aside>

      <main id="main" className="relative flex min-h-dvh flex-col justify-center px-4 py-12 sm:px-8">
        <div className="absolute end-3 top-3 flex items-center gap-1">
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo size="lg" />
          </div>
          <h1 className="text-h1 font-extrabold">{isSignIn ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-2 text-ink-2">
            {isSignIn ? "Sign in to find or become a tutor at KNUST." : "Use your KNUST student email to get started."}
          </p>

          <div role="tablist" aria-label="Sign in or create account" className="tabs mt-6">
            {[
              { key: "signin", label: "Sign in" },
              { key: "signup", label: "Create account" },
            ].map(({ key, label }) => (
              <button
                key={key}
                id={`tab-${key}`}
                role="tab"
                type="button"
                aria-selected={activeTab === key}
                aria-controls={`panel-${key}`}
                tabIndex={activeTab === key ? 0 : -1}
                onClick={() => setActiveTab(key)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    const next = key === "signin" ? "signup" : "signin";
                    setActiveTab(next);
                    requestAnimationFrame(() => document.getElementById(`tab-${next}`)?.focus());
                  }
                }}
                className="tab"
              >
                {label}
              </button>
            ))}
          </div>

          {isSignIn && (
            <div id="panel-signin" role="tabpanel" aria-labelledby="tab-signin" className="mt-6">
              <form onSubmit={signInForm.handleSubmit(onSignIn)} noValidate className="flex flex-col gap-5">
                <FormField
                  id="signin-email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck="false"
                  label="Student email"
                  icon={Mail}
                  placeholder="yourname@st.knust.edu.gh"
                  error={signInForm.formState.errors.email}
                  {...signInForm.register("email", {
                    required: "Student email is required",
                    pattern: { value: KNUST_EMAIL_PATTERN, message: "Please enter a valid @st.knust.edu.gh email" },
                  })}
                />
                <PasswordField
                  id="signin-password"
                  label="Password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  error={signInForm.formState.errors.password}
                  {...signInForm.register("password", {
                    required: "Password is required",
                    minLength: { value: 8, message: "Password must be at least 8 characters" },
                  })}
                />
                <div className="-mt-2 flex justify-end">
                  <button type="button" onClick={() => setForgotOpen(true)} className="btn btn-ghost btn-sm -me-3 text-brand-ink">
                    Forgot password?
                  </button>
                </div>
                <button type="submit" disabled={signInForm.formState.isSubmitting} className="btn btn-primary btn-block">
                  {signInForm.formState.isSubmitting ? (
                    <>
                      <Loader2 aria-hidden="true" className="animate-spin" /> Signing in...
                    </>
                  ) : (
                    <>
                      Sign in <ArrowRight aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <fieldset className="mt-6 rounded-xl border border-line p-3">
                <legend className="px-2 text-sm font-semibold text-ink-2">Quick demo accounts</legend>
                <div className="grid grid-cols-3 gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemoAccount("student@st.knust.edu.gh", "Password123")}>
                    Student
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemoAccount("tutor@st.knust.edu.gh", "Password123")}>
                    Tutor
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemoAccount("admin@studypair.knust.edu.gh", "AdminPassword123!")}>
                    Admin
                  </button>
                </div>
              </fieldset>
            </div>
          )}

          {!isSignIn && (
            <div id="panel-signup" role="tabpanel" aria-labelledby="tab-signup" className="mt-6">
              <form onSubmit={signUpForm.handleSubmit(onSignUp)} noValidate className="flex flex-col gap-5">
                <FormField
                  id="signup-name"
                  label="Full name"
                  icon={User}
                  autoComplete="name"
                  placeholder="e.g. Kofi Mensah"
                  error={signUpForm.formState.errors.fullName}
                  {...signUpForm.register("fullName", {
                    required: "Full name is required",
                    minLength: { value: 2, message: "That name looks too short" },
                  })}
                />
                <FormField
                  id="signup-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck="false"
                  label="Student email"
                  icon={Mail}
                  placeholder="yourname@st.knust.edu.gh"
                  error={signUpForm.formState.errors.email}
                  hint="Must be your KNUST email, e.g. yourname@st.knust.edu.gh"
                  {...signUpForm.register("email", {
                    required: "Student email is required",
                    pattern: { value: KNUST_EMAIL_PATTERN, message: "Please enter a valid @st.knust.edu.gh email" },
                  })}
                />
                <FormField
                  id="signup-refId"
                  label="Reference ID (index number)"
                  icon={IdCard}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Your KNUST index number"
                  error={signUpForm.formState.errors.referenceId}
                  hint="Your official KNUST student index number"
                  {...signUpForm.register("referenceId", {
                    required: "Reference ID is required",
                    pattern: { value: /^\d{6,10}$/, message: "Numbers only, 6–10 digits" },
                  })}
                />
                <PasswordField
                  id="signup-password"
                  label="Password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  error={signUpForm.formState.errors.password}
                  hint="At least 8 characters with upper case, lower case and a number"
                  {...signUpForm.register("password", {
                    required: "Password is required",
                    minLength: { value: 8, message: "Password must be at least 8 characters" },
                    pattern: {
                      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
                      message: "Include an uppercase letter, lowercase letter, and a number",
                    },
                  })}
                />
                <PasswordField
                  id="signup-confirmPassword"
                  label="Confirm password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  error={signUpForm.formState.errors.confirmPassword}
                  {...signUpForm.register("confirmPassword", {
                    required: "Please confirm your password",
                    validate: (value) => value === signUpForm.getValues("password") || "Passwords do not match",
                  })}
                />
                <button type="submit" disabled={signUpForm.formState.isSubmitting} className="btn btn-primary btn-block">
                  {signUpForm.formState.isSubmitting ? (
                    <>
                      <Loader2 aria-hidden="true" className="animate-spin" /> Creating account...
                    </>
                  ) : (
                    <>
                      Create account <ArrowRight aria-hidden="true" />
                    </>
                  )}
                </button>
                <button type="button" onClick={fillDemoData} className="btn btn-ghost btn-sm self-center text-ink-2">
                  Fill demo data (dev only)
                </button>
              </form>
            </div>
          )}

          <p className="mt-8 text-center text-sm text-ink-3">
            By continuing you agree to our{" "}
            <Link to="/guidelines" className="font-semibold text-brand-ink underline underline-offset-2">Community Guidelines</Link>{" "}
            and{" "}
            <Link to="/privacy" className="font-semibold text-brand-ink underline underline-offset-2">Privacy Policy</Link>.
          </p>
          <p className="mt-2 text-center text-sm">
            <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-brand-ink no-underline hover:underline">
              Back to home
            </Link>
          </p>
        </div>
      </main>

      {forgotOpen && (
        <Dialog title="Password reset" onClose={() => setForgotOpen(false)}>
          <p className="text-ink-2">
            StudyPair accounts are linked to your official <strong className="text-ink">@st.knust.edu.gh</strong> university
            credentials. If you forgot your password, please contact the KNUST UITS student help desk or reach our campus
            coordinator at{" "}
            <a href="mailto:support@studypair.knust.edu.gh" className="font-semibold text-brand-ink underline underline-offset-2">
              support@studypair.knust.edu.gh
            </a>
            .
          </p>
          <div className="mt-5 flex justify-end">
            <button type="button" onClick={() => setForgotOpen(false)} className="btn btn-primary" autoFocus>
              Got it
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
