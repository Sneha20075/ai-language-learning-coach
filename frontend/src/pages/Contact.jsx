import { Link } from "react-router-dom";
import { Code2, MessageSquare, UserPlus, ArrowUpRight, ArrowRight } from "lucide-react";

const REPO_URL = "https://github.com/Sneha20075/ai-language-learning-coach";

function Contact() {
  return (
    <div className="page-shell">
      <div className="page-container max-w-5xl space-y-10">
        <header className="rounded-3xl bg-dark-panel text-white p-8 sm:p-12 relative overflow-hidden">
          <div className="bg-grid-dark opacity-50 absolute inset-0 pointer-events-none" />
          <div className="relative z-10 space-y-4 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold">
              Contact &amp; Links
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Explore the project or get involved
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              LinguaCoach is a student mini-project. Use the verified links below to view the source code, launch the AI coach, or join the waitlist.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="card-hover flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                <Code2 size={22} aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">Source Code</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Browse the code, setup guide, and tests in the official GitHub repository.
              </p>
            </div>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary w-full"
            >
              Open GitHub
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>

          <div className="card-hover flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center">
                <MessageSquare size={22} aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">AI Coach</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Log in to start a conversation, practice grammar, or upload an image.
              </p>
            </div>
            <Link to="/ai-coach" className="btn-primary w-full">
              Open AI Coach
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="card-hover flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                <UserPlus size={22} aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">Beta Waitlist</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Add your basic details to the project waitlist stored in MongoDB.
              </p>
            </div>
            <Link to="/join-beta" className="btn-secondary w-full">
              Join Waitlist
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Contact;
