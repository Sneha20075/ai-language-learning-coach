import { Link } from "react-router-dom";
import {
  MessageSquare,
  Camera,
  BookOpen,
  Layers,
  HelpCircle,
  TrendingUp,
  ArrowRight,
} from "lucide-react";

const FEATURES = [
  {
    title: "AI Coach",
    description:
      "Chat in your target language with structured grammar feedback, conversation history, and voice input.",
    icon: MessageSquare,
    path: "/ai-coach",
  },
  {
    title: "Photo Translator",
    description:
      "Take a photo or sketch an object to learn its word, pronunciation, example sentence, and a quick quiz.",
    icon: Camera,
    path: "/object-detection",
  },
  {
    title: "Learn",
    description:
      "Structured daily lessons featuring a word of the day, grammar tip, short dialogue, and check questions.",
    icon: BookOpen,
    path: "/learn",
  },
  {
    title: "Flashcards",
    description:
      "Practice vocabulary with server-side SM-2 spaced repetition and keyboard shortcuts.",
    icon: Layers,
    path: "/flashcards",
  },
  {
    title: "Quiz",
    description:
      "Multiple-choice quizzes matched to your target language and proficiency level, with instant grading.",
    icon: HelpCircle,
    path: "/quiz",
  },
  {
    title: "Progress",
    description:
      "Track real XP, daily streaks, completed lessons, skill averages, and past grammar mistakes.",
    icon: TrendingUp,
    path: "/progress",
  },
];

function Home() {
  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <span className="badge-primary">AI-Powered Language Practice</span>
          <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
            Practice a new language with clear, honest feedback
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            LinguaCoach combines interactive AI chat, grammar corrections, photo translation, flashcards, and quizzes in one simple study workspace.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link to="/signup" className="btn-primary w-full sm:w-auto px-6 py-3">
              Get started
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/login" className="btn-secondary w-full sm:w-auto px-6 py-3">
              Log in
            </Link>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Everything you need to practice
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Supported languages: Spanish, French, German, Japanese, Hindi, and English.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link
                  key={feature.path}
                  to={feature.path}
                  className="card-hover flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Icon size={22} aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{feature.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{feature.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
                    Open {feature.title}
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-14 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto bg-indigo-600 text-white rounded-3xl p-8 sm:p-12 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Ready to start practicing?
          </h2>
          <p className="text-sm sm:text-base text-indigo-100 max-w-xl mx-auto">
            Create a free account to save your progress, review flashcards with SM-2 scheduling, and track your daily streak.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
            <Link
              to="/signup"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition"
            >
              Create account
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-indigo-400 text-white text-sm font-semibold hover:bg-indigo-500 transition"
            >
              Learn how it works
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
