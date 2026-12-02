import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Search, ChevronDown, SearchX, TriangleAlert, X } from "lucide-react";
import AppLayout from "../components/layout/AppLayout";
import TutorCard from "../components/TutorCard";
import EmptyState from "../components/ui/EmptyState";
import { TutorCardSkeleton } from "../components/ui/Skeleton";
import { MOCK_TUTORS } from "../data/tutors";
import { useTutorMode } from "../context/TutorModeContext";
import { useLoader } from "../lib/useLoader";

const LEVELS = ["100", "200", "300", "400"];
const loadTutors = () => MOCK_TUTORS;
const GRID = "grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,19.5rem),1fr))]";

export default function BrowseTutors() {
  const { isTutorMode } = useTutorMode();
  const { status, data: tutors = [], reload } = useLoader(loadTutors);
  const [query, setQuery] = useState("");
  const [activeLevels, setActiveLevels] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("all");

  const availableCourses = useMemo(() => {
    const set = new Set();
    tutors.forEach((t) => t.tags?.forEach((tag) => set.add(tag)));
    return Array.from(set).sort();
  }, [tutors]);

  const toggleLevel = (lvl) => setActiveLevels((prev) => (prev.includes(lvl) ? prev.filter((l) => l !== lvl) : [...prev, lvl]));

  const resetFilters = () => {
    setQuery("");
    setActiveLevels([]);
    setSelectedCourse("all");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tutors.filter((t) => {
      const matchesLevel = activeLevels.length === 0 || activeLevels.includes(String(t.level));
      const matchesCourse = selectedCourse === "all" || t.tags.includes(selectedCourse);
      const matchesQuery =
        !q || t.name.toLowerCase().includes(q) || t.program.toLowerCase().includes(q) || t.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchesLevel && matchesCourse && matchesQuery;
    });
  }, [tutors, query, activeLevels, selectedCourse]);

  if (isTutorMode) return <Navigate to="/app/tutor/requests" replace />;

  const hasFilters = query || activeLevels.length || selectedCourse !== "all";

  return (
    <AppLayout>
      <div className="animate-fade-up">
        <header className="mb-6">
          <h1 className="text-h1 font-extrabold">Find a tutor</h1>
          <p className="mt-1.5 max-w-[56ch] text-ink-2">Peers who have aced your courses, ready to help you do the same.</p>
        </header>

        <div className="mb-6 flex flex-col gap-4">
          <div className="field max-w-2xl">
            <label htmlFor="tutor-search" className="sr-only">Search tutors by name, course or programme</label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
              <input
                id="tutor-search"
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses, subjects or tutor names"
                className="input input-with-icon input-with-action"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="btn btn-ghost btn-icon absolute end-0 top-1/2 size-11 min-h-0 -translate-y-1/2">
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filters">
            {LEVELS.map((lvl) => (
              <button key={lvl} type="button" className="chip-filter" aria-pressed={activeLevels.includes(lvl)} onClick={() => toggleLevel(lvl)}>
                {lvl} level
              </button>
            ))}
            <div className="relative ms-auto min-w-44">
              <label htmlFor="course-filter" className="sr-only">Filter by course</label>
              <select id="course-filter" value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)} className="input">
                <option value="all">All courses</option>
                {availableCourses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-3" />
            </div>
          </div>
        </div>

        {status === "loading" && (
          <div className={GRID} role="status" aria-live="polite">
            <span className="sr-only">Loading tutors</span>
            {Array.from({ length: 6 }, (_, i) => <TutorCardSkeleton key={i} />)}
          </div>
        )}

        {status === "error" && (
          <EmptyState tone="error" icon={TriangleAlert} title="We could not load tutors" body="Check your connection and try again." action={{ label: "Try again", onClick: reload }} />
        )}

        {status === "ready" && (filtered.length > 0 ? (
          <>
            <p className="mb-3 text-sm text-ink-3" role="status" aria-live="polite">
              {filtered.length} verified peer tutor{filtered.length === 1 ? "" : "s"}
            </p>
            <ul className={GRID}>
              {filtered.map((tutor) => (
                <li key={tutor.id}><TutorCard tutor={tutor} /></li>
              ))}
            </ul>
          </>
        ) : (
          <EmptyState
            icon={SearchX}
            title="No tutors match your search"
            body={hasFilters ? "Try removing a level, picking another course, or searching a shorter term." : "No tutors are available right now. Check back soon."}
            action={hasFilters ? { label: "Reset filters", onClick: resetFilters } : undefined}
          />
        ))}
      </div>
    </AppLayout>
  );
}
