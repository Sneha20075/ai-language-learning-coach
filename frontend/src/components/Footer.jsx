import { Link } from "react-router-dom";
import { Languages, ArrowUpRight } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800/80 py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-10">
        <div className="space-y-3 max-w-sm">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center">
              <Languages size={18} aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold text-white tracking-tight">
              Lingua<span className="text-indigo-400">Coach</span>
            </span>
          </Link>
          <p className="text-sm text-slate-400 leading-relaxed">
            A college mini-project for practicing languages with AI chat, grammar feedback, SM-2 flashcards, quizzes, and a photo translator.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 gap-10 sm:gap-16 text-sm">
          <div className="space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Practice
            </h3>
            <ul className="space-y-2.5 text-slate-400">
              <li>
                <Link to="/ai-coach" className="hover:text-white transition">
                  AI Coach
                </Link>
              </li>
              <li>
                <Link to="/object-detection" className="hover:text-white transition">
                  Photo Translator
                </Link>
              </li>
              <li>
                <Link to="/learn" className="hover:text-white transition">
                  Learn
                </Link>
              </li>
              <li>
                <Link to="/flashcards" className="hover:text-white transition">
                  Flashcards
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Project
            </h3>
            <ul className="space-y-2.5 text-slate-400">
              <li>
                <Link to="/about" className="hover:text-white transition">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/join-beta" className="hover:text-white transition">
                  Join Waitlist
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/Sneha20075/ai-language-learning-coach"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition"
                >
                  GitHub
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-sm text-slate-400">
        <span>© {new Date().getFullYear()} LinguaCoach — College Mini Project</span>
        <span>Built with React, Express, MongoDB &amp; Gemini API</span>
      </div>
    </footer>
  );
};

export default Footer;
