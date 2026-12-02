import { Link, useNavigate } from "react-router-dom";
import { Compass, ArrowLeft, Home } from "lucide-react";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";

export default function NotFound() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-dvh flex-col p-4 md:p-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Logo />
        <ThemeToggle />
      </header>

      <main id="main" className="m-auto flex max-w-md animate-fade-up flex-col items-center gap-6 py-12 text-center">
        <span className="grid size-20 place-items-center rounded-3xl bg-brand-soft text-4xl text-brand-ink">
          <Compass aria-hidden="true" className="animate-float" />
        </span>
        <div>
          <p className="font-display text-6xl font-extrabold text-brand-ink" aria-hidden="true">404</p>
          <h1 className="mt-2 text-h1 font-extrabold">Page not found</h1>
          <p className="mt-3 text-ink-2">The page you are looking for does not exist, has moved, or the URL may be mistyped.</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary">
            <ArrowLeft aria-hidden="true" /> Go back
          </button>
          <Link to={isAuthenticated ? "/app/tutors" : "/"} className="btn btn-primary no-underline">
            <Home aria-hidden="true" /> {isAuthenticated ? "Go to workspace" : "Return home"}
          </Link>
        </div>
      </main>

      <footer className="pb-2 text-center text-sm text-ink-3">© 2026 StudyPair KNUST. All rights reserved.</footer>
    </div>
  );
}
