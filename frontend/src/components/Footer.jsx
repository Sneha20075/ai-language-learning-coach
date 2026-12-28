import { Link } from "react-router-dom";
import { Languages } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-white border-t border-slate-200 py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-8">
        <div className="space-y-3 max-w-sm">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Languages size={18} aria-hidden="true" />
            </span>
            <span className="text-base font-bold text-slate-900">LinguaCoach</span>
          </Link>
          <p className="text-sm text-slate-600">
            A college mini-project for practicing languages with AI chat, flashcards, quizzes, and a photo translator.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:gap-16 text-sm">
          <div className="space-y-2.5">
            <h3 className="font-semibold text-slate-900">Practice</h3>
            <ul className="space-y-2 text-slate-600">
              <li>
                <Link to="/ai-coach" className="hover:text-indigo-600 transition">
                  AI Coach
                </Link>
              </li>
              <li>
                <Link to="/object-detection" className="hover:text-indigo-600 transition">
                  Photo Translator
                </Link>
              </li>
              <li>
                <Link to="/learn" className="hover:text-indigo-600 transition">
                  Learn
                </Link>
              </li>
              <li>
                <Link to="/flashcards" className="hover:text-indigo-600 transition">
                  Flashcards
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-semibold text-slate-900">Project</h3>
            <ul className="space-y-2 text-slate-600">
              <li>
                <Link to="/about" className="hover:text-indigo-600 transition">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-indigo-600 transition">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/join-beta" className="hover:text-indigo-600 transition">
                  Join Waitlist
                </Link>
              </li>
              <li>
                <Link to="/leaderboard" className="hover:text-indigo-600 transition">
                  Leaderboard
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-slate-200 text-sm text-slate-500">
        © {new Date().getFullYear()} LinguaCoach — College Mini Project
      </div>
    </footer>
  );
};

export default Footer;
