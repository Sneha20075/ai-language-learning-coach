import { Link } from "react-router-dom";
import { Code2, MessageSquare, UserPlus } from "lucide-react";

const REPO_URL = "https://github.com/Sneha20075/ai-language-learning-coach";

function Contact() {
  return (
    <div className="page-shell">
      <div className="page-container max-w-4xl space-y-10">
        <header className="space-y-3">
          <span className="badge-primary">Contact</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
            Connect with the project
          </h1>
          <p className="text-base text-slate-600 max-w-2xl">
            LinguaCoach is a student mini-project. Use the links below to view the source code, try the AI coach, or join the waitlist.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="card flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Code2 size={22} aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Source Code</h2>
              <p className="text-sm text-slate-600">
                Inspect the codebase, documentation, or report an issue on GitHub.
              </p>
            </div>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary w-full"
            >
              Open GitHub
            </a>
          </div>

          <div className="card flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <MessageSquare size={22} aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Try AI Coach</h2>
              <p className="text-sm text-slate-600">
                Log in to start a conversation, practice grammar, or upload a photo.
              </p>
            </div>
            <Link to="/ai-coach" className="btn-primary w-full">
              Open AI Coach
            </Link>
          </div>

          <div className="card flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <UserPlus size={22} aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Waitlist</h2>
              <p className="text-sm text-slate-600">
                Submit your basic details to be recorded in the project waitlist database.
              </p>
            </div>
            <Link to="/join-beta" className="btn-secondary w-full">
              Join Waitlist
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Contact;
