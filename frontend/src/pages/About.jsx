import { Link } from "react-router-dom";
import { BookOpen, Cpu, ShieldCheck, Layers, ArrowRight } from "lucide-react";

const STACK_ITEMS = [
  {
    title: "Frontend",
    detail: "React 19, Vite, Tailwind CSS v4, React Router, and Axios.",
    icon: Layers,
  },
  {
    title: "Backend & Database",
    detail: "Express 5 REST API with Mongoose (MongoDB) and JWT authentication.",
    icon: ShieldCheck,
  },
  {
    title: "AI Engine",
    detail: "Google Gemini API via the @google/genai SDK using structured JSON outputs.",
    icon: Cpu,
  },
  {
    title: "Learning Science",
    detail: "Server-side SuperMemo SM-2 spaced repetition and IST daily streak tracking.",
    icon: BookOpen,
  },
];

function About() {
  return (
    <div className="page-shell">
      <div className="page-container max-w-4xl space-y-10">
        <header className="space-y-3">
          <span className="badge-primary">About the Project</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
            Built to make language practice practical and transparent
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
            LinguaCoach is a college mini-project designed to help learners practice conversations, review vocabulary, check grammar, and learn words from photos using live AI feedback.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">Project Goal</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Many learners memorize word lists without practicing real sentences. LinguaCoach pairs structured lessons and SM-2 flashcards with interactive chat and image-based vocabulary practice.
            </p>
          </div>
          <div className="card space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">Honest Tracking</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              All XP, streaks, quiz results, and grammar mistakes displayed on your Progress page come directly from MongoDB. New accounts start at zero until real study activity occurs.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Technology Stack</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STACK_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card bg-indigo-50 border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">Known Limitations</h2>
            <p className="text-sm text-slate-700">
              AI-generated replies require a valid Gemini API key and internet access. Voice input depends on browser Web Speech API support.
            </p>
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
