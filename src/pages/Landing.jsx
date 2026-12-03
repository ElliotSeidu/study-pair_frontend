import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PublicLayout from "../components/layout/PublicLayout";
import {
  Search, Users, ArrowRight, Mail, ShieldCheck, HeartHandshake, ChevronDown, GraduationCap,
  UserPlus, Send, ListChecks, BellRing, ClipboardList, BadgeCheck, BookPlus, Inbox, Smartphone,
  MessageCircle, XCircle, Eye, BookOpen,
} from "lucide-react";

const AUDIENCES = [
  {
    key: "students",
    label: "For students",
    steps: [
      { icon: UserPlus, title: "Create an account", desc: "Sign up with your @st.knust.edu.gh email and complete your profile." },
      { icon: Search, title: "Browse tutors by course", desc: "Search by course code, tutor name or level to find a peer who has done the course." },
      { icon: Send, title: "Send a request", desc: "Open a tutor's profile, pick an open slot and send your request: 1-on-1 or group." },
      { icon: ListChecks, title: "Track it in My Requests", desc: "See every request as pending, accepted or declined, and cancel one while it is pending." },
      { icon: BellRing, title: "Get notified", desc: "You are notified when the tutor responds. Once accepted, message them on WhatsApp." },
    ],
  },
  {
    key: "tutors",
    label: "For tutors",
    steps: [
      { icon: UserPlus, title: "Sign up", desc: "Use the same KNUST account and switch to tutor mode any time." },
      { icon: ClipboardList, title: "Apply to tutor a course", desc: "Tell us which course you scored well in and why you are qualified." },
      { icon: BadgeCheck, title: "Wait for admin approval", desc: "An admin reviews your application. You are notified of the decision." },
      { icon: BookPlus, title: "Add the course", desc: "Courses unlock only from an approved application. Set venue, time and session type." },
      { icon: Inbox, title: "Accept or decline requests", desc: "Incoming student requests land in one list. Accept the ones that fit your timetable." },
    ],
  },
];

const features = [
  { icon: HeartHandshake, title: "Peer-to-peer tutoring", desc: "Learn from students who have already taken your course, in 1-on-1 or group sessions." },
  { icon: GraduationCap, title: "Built around KNUST courses", desc: "Browse by course code and level. Accounts are for KNUST students with a university email." },
  { icon: ShieldCheck, title: "Tutors are approved first", desc: "A tutor can only list a course after an admin approves their application for it." },
  { icon: ListChecks, title: "Clear request tracking", desc: "Every request shows its status, and you can cancel it while it is still pending." },
  { icon: BellRing, title: "Notifications that matter", desc: "In-app updates when a request is accepted or declined, plus optional device notifications." },
  { icon: Smartphone, title: "Mobile-first and installable", desc: "Made for phones. Install StudyPair to your home screen like an app (PWA)." },
];

const trustSteps = [
  "Tutor applies for a specific course",
  "Admin reviews the application",
  "Approved: the course can be added to their offerings",
  "Students can then find and request them",
];
const studentControls = [
  { icon: XCircle, text: "Cancel any request while it is pending." },
  { icon: Eye, text: "See the status of every request in one place." },
  { icon: MessageCircle, text: "Messaging opens only after a tutor accepts your request." },
  { icon: Mail, text: "Only KNUST email accounts can sign up." },
];

// Static examples: tutor data requires sign-in, so the public page cannot load real courses.
// TODO(content): replace with a public course list endpoint if you want live data here.
const exampleCourses = ["CHEM 101", "COE 157", "CSM 251", "CSM 253", "EE 205", "MATH 151", "MATH 153", "ME 159", "PHY 107"];

const faqs = [
  ["Who can join StudyPair?", "Any KNUST student with an @st.knust.edu.gh email. You can browse tutors and send requests, and you can also apply to tutor."],
  ["How do I become a tutor?", "Switch to tutor mode and apply to tutor a course you did well in. Once an admin approves the application, you can add the course and open slots."],
  ["How does approval work?", "Every tutoring application is reviewed by an admin. You are notified of the decision, and a course can only be added after it is approved."],
  ["How do requests work?", "Pick an open slot on a tutor's profile and send a request. The tutor accepts or declines, and you can follow it in My Requests. After acceptance you can message them on WhatsApp."],
  // TODO(content): confirm the official pricing statement before launch.
  ["Does it cost anything?", "StudyPair is a peer-to-peer platform for KNUST students, and the app itself has no payment features."],
  ["Can I install it on my phone?", "Yes. In your browser menu choose Install app or Add to Home Screen. StudyPair then opens like a normal app."],
  ["What about my data and privacy?", "We only ask for what the platform needs to match you with tutors. Read the Privacy Policy for the details."],
];

const ANCHORS = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#trust", label: "Trust" },
  { href: "#courses", label: "Courses" },
  { href: "#faq", label: "FAQ" },
];

function HowItWorks() {
  const [active, setActive] = useState("students");
  const current = AUDIENCES.find((a) => a.key === active);
  const move = (dir) => {
    const i = AUDIENCES.findIndex((a) => a.key === active);
    const next = AUDIENCES[(i + dir + AUDIENCES.length) % AUDIENCES.length].key;
    setActive(next);
    requestAnimationFrame(() => document.getElementById(`how-tab-${next}`)?.focus());
  };
  return (
    <section id="how" aria-labelledby="how-title" className="reveal">
      <h2 id="how-title" className="text-h2 font-bold">How it works</h2>
      <p className="mt-2 max-w-[56ch] text-ink-2">Two ways in, one account. Pick your track.</p>

      <div role="tablist" aria-label="How it works for" className="tabs mt-6 max-w-sm">
        {AUDIENCES.map(({ key, label }) => (
          <button
            key={key}
            id={`how-tab-${key}`}
            role="tab"
            type="button"
            aria-selected={active === key}
            aria-controls={`how-panel-${key}`}
            tabIndex={active === key ? 0 : -1}
            onClick={() => setActive(key)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
              if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
            }}
            className="tab"
          >
            {label}
          </button>
        ))}
      </div>

      <div id={`how-panel-${current.key}`} role="tabpanel" aria-labelledby={`how-tab-${current.key}`} className="steps-wrap mt-8">
        <ol className="steps">
          {current.steps.map(({ icon: Icon, title, desc }, i) => (
            <li key={title} className="step">
              <span className="step-badge"><Icon aria-hidden="true" /></span>
              <p className="step-num">Step {i + 1}</p>
              <div className="step-body">
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1 text-ink-2">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function Landing() {
  // Scroll-driven reveals and the hero float start only after real user input (keeps the initial load light).
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const events = ["wheel", "touchstart", "keydown", "pointerdown"];
    const on = () => { root.dataset.reveal = "1"; setMoving(true); events.forEach((e) => window.removeEventListener(e, on)); };
    events.forEach((e) => window.addEventListener(e, on, { passive: true }));
    return () => { events.forEach((e) => window.removeEventListener(e, on)); delete root.dataset.reveal; };
  }, []);

  return (
    <PublicLayout anchors={ANCHORS}>
      <div data-motion={moving ? "on" : "off"} className="mx-auto flex w-full max-w-[1280px] flex-col gap-20 overflow-x-clip px-4 py-8 md:gap-28 md:px-8 md:py-12">
        {/* Hero */}
        <section className="flex flex-col items-center gap-12 md:flex-row md:justify-between">
          <div className="flex max-w-2xl flex-1 flex-col gap-6 animate-fade-up">
            <div className="flex w-fit items-center gap-2 rounded-full border border-outline-variant/60 bg-surface-container-low px-4 py-1.5 dark:border-white/10 dark:bg-white/5">
              <span className="h-2 w-2 rounded-full bg-student-teal" />
              <span className="text-sm font-medium text-on-surface-variant dark:text-ink-2">
                Academic Synergy at KNUST
              </span>
            </div>

            <h1 className="font-display text-4xl font-bold leading-tight text-on-surface dark:text-white md:text-5xl md:leading-[1.1]">
              Find a study partner,
              <br />
              <span className="text-student-teal dark:text-primary-fixed-dim">master your courses.</span>
            </h1>

            <p className="text-lg leading-relaxed text-on-surface-variant dark:text-ink-2">
              Get 1-on-1 help or join group sessions with peers who have been there before.
              Exclusive to KNUST students.
            </p>

            <div className="pt-2">
              <Link
                to="/sign-in"
                className="group flex w-full sm:w-fit items-center justify-center gap-3 rounded-xl bg-student-teal px-8 py-4 text-lg
                  font-medium text-white shadow-sm transition-all duration-150 hover:bg-primary active:scale-95"
              >
                <Mail className="h-5 w-5" />
                Sign In with KNUST Email
                <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <p className="ml-2 mt-3 text-xs font-semibold uppercase tracking-wide text-outline dark:text-ink-3">
                Requires @st.knust.edu.gh
              </p>
            </div>
          </div>

          {/* Floating cards visual */}
          <div className="relative flex h-[360px] w-full flex-1 items-center justify-center overflow-hidden md:h-[480px]">
            <div className="absolute inset-0 z-[-1] rounded-full bg-student-teal/5 blur-3xl dark:bg-student-teal/10" />

            <div className="relative aspect-square w-full max-w-sm">
              <div
                className="absolute right-0 top-[5%] z-10 w-52 sm:w-60 rotate-3 rounded-2xl border border-white/60 bg-white/70
                  p-4 shadow-lg backdrop-blur-md transition-transform duration-300 hover:rotate-0 animate-float
                  dark:border-white/10 dark:bg-dark-surface/80"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-on-surface dark:text-white">CS 311 Tutoring</p>
                    <p className="text-xs text-on-surface-variant dark:text-ink-3">Today, 2:00 PM</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="rounded-full bg-status-confirmed/10 px-2 py-1 text-xs font-semibold text-status-confirmed">
                    Confirmed
                  </span>
                  <div className="flex -space-x-2">
                    <div className="h-6 w-6 rounded-full border-2 border-white bg-student-teal dark:border-dark-surface" />
                    <div className="h-6 w-6 rounded-full border-2 border-white bg-student-teal dark:border-dark-surface" />
                  </div>
                </div>
              </div>

              <div
                className="absolute bottom-[10%] left-0 z-20 w-48 sm:w-52 -rotate-2 rounded-2xl border border-white/60 bg-white/70
                  p-4 shadow-lg backdrop-blur-md transition-transform duration-300 hover:rotate-0 animate-float
                  dark:border-white/10 dark:bg-dark-surface/80"
                style={{ animationDelay: "1s" }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-high text-primary dark:bg-white/10 dark:text-primary-fixed-dim">
                    <Users className="h-5 w-5" />
                  </div>
                  <span className="text-xs text-outline dark:text-ink-3">Just now</span>
                </div>
                <p className="mt-2 text-sm font-medium text-on-surface dark:text-white">Math 251 Request</p>
                <p className="text-xs text-on-surface-variant dark:text-ink-3">Looking for study partner</p>
              </div>

              <div
                className="absolute left-[30%] top-[35%] z-0 flex h-24 w-24 sm:h-28 sm:w-28 rotate-6 flex-col items-center justify-center
                  gap-2 rounded-2xl border border-white/60 bg-white/70 shadow-lg backdrop-blur-md
                  transition-transform duration-300 hover:rotate-0 animate-float
                  dark:border-white/10 dark:bg-dark-surface/80"
                style={{ animationDelay: "2s" }}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-fixed text-student-teal dark:bg-student-teal/20 dark:text-student-teal">
                  <Users className="h-5 w-5" />
                </div>
                <span className="text-xs text-on-surface dark:text-ink-2">Peer Chat</span>
              </div>
            </div>
          </div>
        </section>

        <HowItWorks />

        {/* Features */}
        <section id="features" aria-labelledby="features-title" className="reveal">
          <h2 id="features-title" className="text-h2 font-bold">Why StudyPair</h2>
          <p className="mt-2 max-w-[56ch] text-ink-2">Not a generic tutoring app. A platform made for your courses, your campus and your peers.</p>
          <div className="cq-grid mt-6">
            <ul>
              {features.map(({ icon: Icon, title, desc }) => (
                <li key={title} className="card flex flex-col gap-3 p-5">
                  <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-xl text-brand-ink"><Icon aria-hidden="true" /></span>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="text-ink-2">{desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" aria-labelledby="trust-title" className="reveal">
          <h2 id="trust-title" className="text-h2 font-bold">Trust and quality</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="card p-5 md:p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold"><BadgeCheck aria-hidden="true" className="text-brand-ink" /> How tutors are vetted</h3>
              <ol className="mt-4 grid gap-3">
                {trustSteps.map((t, i) => (
                  <li key={t} className="flex items-start gap-3">
                    <span className="tnum grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand-ink">{i + 1}</span>
                    <span className="text-ink-2">{t}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="card p-5 md:p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck aria-hidden="true" className="text-brand-ink" /> You stay in control</h3>
              <ul className="mt-4 grid gap-3">
                {studentControls.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-3">
                    <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-brand-ink" />
                    <span className="text-ink-2">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Courses preview */}
        <section id="courses" aria-labelledby="courses-title" className="reveal">
          <h2 id="courses-title" className="text-h2 font-bold">Courses you can find help with</h2>
          <p className="mt-2 text-ink-2">Examples of courses students look for help with. Sign in to see which tutors teach what.</p>
          <ul className="snap-row mt-6" aria-label="Example courses">
            {exampleCourses.map((code) => (
              <li key={code}>
                <Link to="/sign-in" className="card flex min-h-14 items-center gap-2.5 px-4 py-3 font-semibold no-underline hover:border-line-strong">
                  <BookOpen aria-hidden="true" className="text-brand-ink" /> {code}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ: native exclusive accordion */}
        <section id="faq" aria-labelledby="faq-title" className="reveal mx-auto w-full max-w-3xl">
          <h2 id="faq-title" className="text-h2 font-bold">Frequently asked questions</h2>
          <div className="mt-6 grid gap-3">
            {faqs.map(([q, a]) => (
              <details key={q} name="faq" className="acc">
                <summary>{q}<ChevronDown aria-hidden="true" /></summary>
                <p className="acc-body">
                  {a}{" "}
                  {q.startsWith("What about my data") && <Link to="/privacy" className="font-semibold text-brand-ink underline underline-offset-2">Privacy Policy</Link>}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section aria-labelledby="join-title" className="reveal card flex flex-col items-center gap-4 px-6 py-12 text-center">
          <h2 id="join-title" className="text-h2 font-bold">Ready to study smarter?</h2>
          <p className="max-w-[48ch] text-ink-2">Join your coursemates on StudyPair, or share what you know and become a tutor.</p>
          <div className="mt-2 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link to="/sign-in?tab=signup" className="btn btn-primary no-underline">Create your account <ArrowRight aria-hidden="true" /></Link>
            <Link to="/sign-in?tab=signup" className="btn btn-outline no-underline"><GraduationCap aria-hidden="true" /> Become a tutor</Link>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
