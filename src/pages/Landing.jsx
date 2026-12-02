import { Link } from "react-router-dom";
import PublicLayout from "../components/layout/PublicLayout";
import { Search, CalendarDays, Users, ArrowRight, Mail, ShieldCheck, Sparkles, TrendingUp, Clock, ChevronDown, Star } from "lucide-react";
import Avatar from "../components/ui/Avatar";

const steps = [
  { icon: Search, title: "Find a course", desc: "Search for the KNUST courses you need help with or want to study together." },
  { icon: CalendarDays, title: "Book a slot", desc: "Schedule a 1-on-1 session or join an upcoming group slot that fits your timetable." },
  { icon: Users, title: "Learn together", desc: "Meet on campus or virtually and master concepts with peers who understand the material." },
];

const whyUs = [
  { icon: ShieldCheck, title: "KNUST students only", desc: "Every account is verified with a @st.knust.edu.gh email, so you always learn with real peers." },
  { icon: Sparkles, title: "Peer-to-peer, not paid tuition", desc: "Get help from students who have already aced the course, without private tutoring fees." },
  { icon: Clock, title: "Fits your timetable", desc: "Book a 1-on-1 slot or drop into a group session, on campus or virtual, whenever it works." },
  { icon: TrendingUp, title: "Build real experience", desc: "Strong in a course? Tutor it, deepen your own understanding and build a track record." },
];

const faqs = [
  ["Who can use StudyPair?", "Any KNUST student with an @st.knust.edu.gh email can browse tutors and request sessions."],
  ["Does it cost anything?", "No. StudyPair is peer-to-peer. Tutors are fellow students, and sessions are arranged between you."],
  ["How do I become a tutor?", "Switch to tutor mode, apply to teach a course you scored well in, and an admin reviews your application. Once approved you can create the course and open slots."],
  ["What happens after I request a session?", "Your tutor accepts or declines. When they accept, you can message them on WhatsApp or join the group chat."],
];

export default function Landing() {
  return (
    <PublicLayout>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 overflow-x-clip px-4 pb-20 pt-10 md:gap-28 md:px-8 md:pt-16">
        {/* Hero */}
        <section className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]" aria-labelledby="hero-title">
          <div className="flex flex-col items-start gap-6">
            <p className="pill pill-brand"><span className="size-2 rounded-full bg-brand" aria-hidden="true" /> Academic synergy at KNUST</p>
            <h1 id="hero-title" className="text-display font-extrabold">
              Find a study partner, <span className="text-brand-ink">master your courses.</span>
            </h1>
            <p className="max-w-[48ch] text-lg text-ink-2">
              Get 1-on-1 help or join group sessions with peers who have been there before. Exclusive to KNUST students.
            </p>
            <div className="flex w-full flex-col gap-2 sm:w-auto">
              <Link to="/sign-in" viewTransition className="btn btn-primary min-h-14 px-7 text-lg no-underline">
                <Mail aria-hidden="true" /> Sign in with KNUST email <ArrowRight aria-hidden="true" />
              </Link>
              <p className="text-sm text-ink-3">Requires an @st.knust.edu.gh address</p>
            </div>
          </div>

          {/* Product preview */}
          <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
            <div className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-brand-soft blur-3xl" />
            <div className="card grid gap-3 p-4 shadow-[var(--shadow-float)]">
              <div className="flex items-center gap-3">
                <Avatar name="Kwame Mensah" color="#0E7490" />
                <div>
                  <p className="font-bold leading-tight">Kwame Mensah</p>
                  <p className="text-sm text-ink-2">Computer Engineering · Level 300</p>
                  <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold"><Star className="fill-current text-warn" /> 4.9</p>
                </div>
              </div>
              <div className="flex gap-2"><span className="chip">MATH 151</span><span className="chip">COE 157</span></div>
              <div className="flex items-center justify-between border-t border-line pt-3">
                <p className="text-sm font-semibold text-success">4 slots open</p>
                <span className="btn btn-primary btn-sm">View tutor</span>
              </div>
            </div>
            <div className="card mt-3 ms-8 flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-bold">MATH 151</p>
                <p className="text-sm text-ink-2">Monday, 09:00 AM</p>
              </div>
              <span className="pill pill-accepted">Accepted</span>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-title">
          <h2 id="how-title" className="text-h2 font-bold">How it works</h2>
          <ol className="snap-row mt-6 md:grid md:grid-cols-3 md:overflow-visible">
            {steps.map(({ icon: Icon, title, desc }, i) => (
              <li key={title} className="card w-[80%] max-w-sm p-5 sm:w-[60%] md:w-auto md:max-w-none">
                <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-xl text-brand-ink"><Icon aria-hidden="true" /></span>
                <h3 className="mt-4 text-h3 font-bold">{i + 1}. {title}</h3>
                <p className="mt-2 text-ink-2">{desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Why */}
        <section aria-labelledby="why-title">
          <h2 id="why-title" className="text-h2 font-bold">Why StudyPair</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {whyUs.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="card flex gap-4 p-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl text-brand-ink"><Icon aria-hidden="true" /></span>
                <div>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-1 text-ink-2">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ: native exclusive accordion */}
        <section aria-labelledby="faq-title" className="mx-auto w-full max-w-3xl">
          <h2 id="faq-title" className="text-h2 font-bold">Questions</h2>
          <div className="mt-6 grid gap-3">
            {faqs.map(([q, a]) => (
              <details key={q} name="faq" className="acc">
                <summary>{q}<ChevronDown aria-hidden="true" /></summary>
                <p className="acc-body">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="card flex flex-col items-center gap-4 px-6 py-12 text-center">
          <h2 className="text-h2 font-bold">Ready to study smarter?</h2>
          <p className="max-w-[44ch] text-ink-2">Join your coursemates on StudyPair and find your study partner today.</p>
          <Link to="/sign-in" viewTransition className="btn btn-primary no-underline">Get started <ArrowRight aria-hidden="true" /></Link>
        </section>
      </div>
    </PublicLayout>
  );
}
