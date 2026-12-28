import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  MessageSquare,
  Camera,
  BookOpen,
  Layers,
  HelpCircle,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Globe,
  Sparkles,
} from "lucide-react";
import { SUPPORTED_LANGUAGES } from "../utils/languages";

const FEATURES = [
  {
    title: "AI Coach",
    description:
      "Have natural conversations with last-10-message memory, three distinct coach personalities, voice input, and clear grammar feedback.",
    icon: MessageSquare,
    path: "/ai-coach",
    span: "lg:col-span-2",
    tone: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
  {
    title: "Photo Translator",
    description:
      "Capture a photo, upload an image, or draw a sketch to learn vocabulary, pronunciation, and a quick quiz.",
    icon: Camera,
    path: "/object-detection",
    span: "lg:col-span-1",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  {
    title: "Flashcards",
    description:
      "Review vocabulary with server-side SuperMemo SM-2 scheduling and full keyboard shortcuts.",
    icon: Layers,
    path: "/flashcards",
    span: "lg:col-span-1",
    tone: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
  {
    title: "Learn",
    description:
      "Daily structured lessons with a word of the day, grammar tip, practice dialogue, and quick check questions.",
    icon: BookOpen,
    path: "/learn",
    span: "lg:col-span-1",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  {
    title: "Quiz",
    description:
      "Multiple-choice quizzes graded on the server with explanations, XP, and daily streak updates.",
    icon: HelpCircle,
    path: "/quiz",
    span: "lg:col-span-1",
    tone: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Pick your languages",
    text: "Choose your native language and target language when creating your account. Switch anytime.",
  },
  {
    step: "02",
    title: "Practice in context",
    text: "Chat with AI Coach, translate real-world photos, read daily lessons, and flip SM-2 flashcards.",
  },
  {
    step: "03",
    title: "Track real progress",
    text: "Every correction, quiz score, XP point, and IST streak day is saved directly in MongoDB.",
  },
];

function Home() {
  return (
    <div>
      {/* Split Flagship Hero */}
      <section className="relative overflow-hidden bg-hero-surface border-b border-slate-200/80">
        <div className="bg-dot-light opacity-50 absolute inset-0 pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-22 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-7 space-y-6"
            >
              <span className="badge-primary">
                <Sparkles size={13} aria-hidden="true" />
                AI Language Practice Studio
              </span>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.08]">
                Learn languages through real conversations and clear feedback.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                Practice writing, speaking, and vocabulary with structured grammar corrections, SM-2 spaced repetition, quizzes, and a photo translator — all in one clean workspace.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link to="/signup" className="btn-primary px-6 py-3 text-base">
                  Get started
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                  Log in
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-emerald-600" aria-hidden="true" />
                  Server-side SM-2 flashcards
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-emerald-600" aria-hidden="true" />
                  Structured grammar logs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-emerald-600" aria-hidden="true" />
                  No fake stats or placeholders
                </span>
              </div>
            </motion.div>

            {/* Right Interactive Example Preview Card (clearly labeled as an example) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl bg-white border border-slate-200 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] overflow-hidden">
                <div className="bg-dark-panel px-5 py-3.5 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="text-xs font-semibold text-slate-100">
                      AI Coach · Example feedback
                    </span>
                  </div>
                  <span className="text-xs font-mono text-indigo-200">Friendly Buddy</span>
                </div>

                <div className="p-5 space-y-4 bg-slate-50/70">
                  <div className="flex justify-end">
                    <div className="bg-indigo-600 text-white text-sm rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[85%] shadow-sm">
                      I goes to the library yesterday.
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm p-4 space-y-3 shadow-sm">
                    <p className="text-sm text-slate-800">
                      Nice try! One small verb tense fix makes it completely natural:
                    </p>
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/90 text-sm space-y-1">
                      <div className="text-xs font-bold uppercase tracking-wide text-amber-800">
                        Correction
                      </div>
                      <p className="font-semibold text-slate-900">
                        I went to the library yesterday.
                      </p>
                      <p className="text-slate-700">
                        "Yesterday" signals past tense, so "go" becomes "went".
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs font-mono text-slate-700">
                      <span className="px-2 py-1 rounded-md bg-slate-100 border border-slate-200">
                        Grammar · 70
                      </span>
                      <span className="px-2 py-1 rounded-md bg-slate-100 border border-slate-200">
                        Clarity · 90
                      </span>
                      <span className="px-2 py-1 rounded-md bg-slate-100 border border-slate-200">
                        Fluency · 80
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Supported Languages Ribbon */}
      <section className="py-5 px-4 bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-2.5 text-sm">
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium mr-2">
            <Globe size={16} className="text-indigo-600" aria-hidden="true" />
            Supported languages:
          </span>
          {SUPPORTED_LANGUAGES.map((lang) => (
            <span
              key={lang}
              className="px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-slate-800 font-medium text-xs sm:text-sm"
            >
              {lang}
            </span>
          ))}
        </div>
      </section>

      {/* Bento Features Grid */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="badge-accent">Workspace Modules</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              Everything you need to build fluency
            </h2>
            <p className="text-base text-slate-600">
              Every module shares your saved target language, XP total, and IST daily streak.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link
                  key={feature.path}
                  to={feature.path}
                  className={`card-hover flex flex-col justify-between gap-6 group ${feature.span}`}
                >
                  <div className="space-y-3.5">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-transform group-hover:scale-105 ${feature.tone}`}
                    >
                      <Icon size={21} aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 group-hover:gap-2.5 transition-all">
                    Open {feature.title}
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}

            {/* Full-width Progress Feature Strip */}
            <Link
              to="/progress"
              className="sm:col-span-2 lg:col-span-3 rounded-2xl bg-dark-panel text-white p-7 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-[0_20px_48px_-16px_rgba(15,23,42,0.45)] transition group"
            >
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <TrendingUp size={24} aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-xl font-bold text-white">
                    Honest Progress Dashboard &amp; PDF Export
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Inspect real activity counts, skill averages, daily streak, and every logged grammar correction from AI Coach. Export a summary PDF anytime.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-semibold group-hover:bg-indigo-50 transition shrink-0">
                View Progress
                <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              How it works
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              A simple loop that turns daily practice into long-term retention.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl bg-slate-50 border border-slate-200/90 p-6 space-y-3"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 text-white font-mono text-xs font-bold">
                  {s.step}
                </span>
                <h3 className="font-display text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Band */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-8 sm:p-12 text-center relative overflow-hidden shadow-[0_24px_60px_-20px_rgba(79,70,229,0.5)]">
          <div className="bg-grid-dark opacity-50 absolute inset-0 pointer-events-none" />
          <div className="relative z-10 space-y-5 max-w-2xl mx-auto">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Start your next study session
            </h2>
            <p className="text-sm sm:text-base text-indigo-100 leading-relaxed">
              Create an account to save your lessons, flashcard reviews, quiz scores, and grammar mistake log.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition shadow-sm"
              >
                Create free account
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/10 border border-white/25 text-white text-sm font-semibold hover:bg-white/20 transition"
              >
                About this project
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
