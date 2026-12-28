import { Link } from "react-router-dom";
import { BookOpen, Cpu, ShieldCheck, Layers, ArrowRight, Info } from "lucide-react";

const STACK_ITEMS = [
  {
    title: "Frontend",
    detail: "React 19, Vite, Tailwind CSS v4, React Router (lazy routes), Framer Motion, and Axios.",
    icon: Layers,
    tone: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
  {
    title: "Backend & Database",
    detail: "Express 5 REST API with Mongoose (MongoDB), JWT auth, rate limiting, and strict CORS.",
    icon: ShieldCheck,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  {
    title: "AI Engine",
    detail: "Google Gemini API via @google/genai reading GEMINI_MODEL with structured JSON output.",
    icon: Cpu,
    tone: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
  {
    title: "Learning Logic",
    detail: "Server-side SuperMemo SM-2 spaced repetition and Asia/Kolkata daily streak tracking.",
    icon: BookOpen,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
];

function About() {
  return (
    <div className="page-shell">
      <div className="page-container max-w-5xl space-y-10">
        {/* Hero */}
        <header className="rounded-3xl bg-dark-panel text-white p-8 sm:p-12 relative overflow-hidden">
          <div className="bg-grid-dark opacity-50 absolute inset-0 pointer-events-none" />
          <div className="relative z-10 space-y-4 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold">
              About LinguaCoach
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              A practical, transparent language learning project
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Built as a college mini-project to unite AI conversation feedback, photo vocabulary translation, structured lessons, quizzes, and server-side SM-2 flashcards.
            </p>
          </div>
        </header>

        {/* Principles */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card space-y-2.5">
            <h2 className="font-display text-xl font-bold text-slate-900">Why we built it</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Memorizing isolated word lists rarely builds real speaking confidence. LinguaCoach focuses on practicing full sentences with clear corrections and scheduled reviews.
            </p>
          </div>
          <div className="card space-y-2.5">
            <h2 className="font-display text-xl font-bold text-slate-900">Honest data only</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every XP point, streak day, quiz grade, skill average, and grammar mistake displayed in the app comes from MongoDB. New accounts start cleanly at zero.
            </p>
          </div>
        </section>

        {/* Tech Stack */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">Technology Stack</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STACK_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card flex items-start gap-4">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}
                  >
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Limitations */}
        <section className="card bg-indigo-50/70 border-indigo-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
              <Info size={20} aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-slate-900">Honest Limitations</h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                Live AI features require a valid Gemini API key and internet access. Voice input depends on browser Web Speech API support. Waitlist entries are stored in MongoDB without sending emails.
              </p>
            </div>
          </div>
          <Link to="/signup" className="btn-primary shrink-0">
            Get started
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}

export default About;
