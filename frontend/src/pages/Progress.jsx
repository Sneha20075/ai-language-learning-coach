import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Flame,
  BookOpen,
  Layers,
  HelpCircle,
  MessageSquare,
  Download,
  Camera,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { toast } from "react-toastify";
import { jsPDF } from "jspdf";
import { api, getApiError } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LoadingState, ErrorState, EmptyState } from "../components/StateViews";

function Progress() {
  const { targetLanguage, syncStats } = useAuth();
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProgress = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/api/features/progress?lang=${encodeURIComponent(targetLanguage)}`);
      if (res.data?.success && res.data.data) {
        setProgress(res.data.data);
        syncStats({
          totalXP: res.data.data.totalXP || 0,
          streak: res.data.data.currentStreak || 0,
          level: res.data.data.level || 1,
        });
      }
    } catch (err) {
      setError(getApiError(err, "Could not load your progress."));
    } finally {
      setLoading(false);
    }
  }, [targetLanguage, syncStats]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const downloadReport = () => {
    if (!progress) return;
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("LinguaCoach Progress Report", 20, 20);
    doc.setFontSize(12);
    doc.text(`Target language: ${progress.targetLanguage}`, 20, 36);
    doc.text(`Total XP: ${progress.totalXP || 0}`, 20, 46);
    doc.text(`Level: ${progress.level || 1}`, 20, 56);
    doc.text(`Current streak: ${progress.currentStreak || 0} days`, 20, 66);
    doc.text(`Longest streak: ${progress.longestStreak || 0} days`, 20, 76);

    doc.text("Activity Summary:", 20, 92);
    doc.text(`Lessons completed: ${progress.stats?.lessonsCompleted || 0}`, 26, 102);
    doc.text(`Flashcards reviewed: ${progress.stats?.flashcardsReviewed || 0}`, 26, 112);
    doc.text(`Quizzes attempted: ${progress.stats?.quizzesAttempted || 0}`, 26, 122);
    doc.text(`AI chat messages: ${progress.stats?.roleplaySessions || 0}`, 26, 132);
    doc.text(`Photos / sketches analyzed: ${progress.stats?.objectsDetected || 0}`, 26, 142);

    doc.save("LinguaCoach_Progress_Report.pdf");
    toast.success("Report downloaded.");
  };

  if (loading) return <LoadingState message="Loading your progress..." />;
  if (error) return <ErrorState message={error} onRetry={fetchProgress} />;
  if (!progress) {
    return (
      <div className="page-shell">
        <EmptyState
          title="No progress yet"
          message="Start a lesson, chat, or flashcard session to see your stats here."
          action={
            <Link to="/learn" className="btn-primary">
              Start learning
            </Link>
          }
        />
      </div>
    );
  }

  const stats = progress.stats || {};
  const skills = progress.skills || {};
  const skillEntries = Object.entries(skills).filter(([, val]) => Number(val) > 0);
  const mistakes = Array.isArray(progress.pastMistakes) ? progress.pastMistakes : [];
  const totalXP = progress.totalXP || 0;
  const level = progress.level || 1;
  const xpIntoLevel = totalXP % 100;
  const totalActivities =
    (stats.lessonsCompleted || 0) +
    (stats.flashcardsReviewed || 0) +
    (stats.quizzesAttempted || 0) +
    (stats.roleplaySessions || 0) +
    (stats.objectsDetected || 0);

  return (
    <div className="page-shell">
      <div className="page-container space-y-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              Your Progress
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              Real activity stored in MongoDB for{" "}
              <span className="font-semibold text-slate-900">{progress.targetLanguage}</span>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher id="progress-language-switcher" />
            <button type="button" onClick={downloadReport} className="btn-secondary">
              <Download size={16} aria-hidden="true" />
              Export PDF
            </button>
          </div>
        </header>

        {/* Dark Hero Summary Banner */}
        <section className="rounded-3xl bg-dark-panel text-white p-7 sm:p-9 relative overflow-hidden shadow-[0_20px_50px_-20px_rgba(15,23,42,0.45)]">
          <div className="bg-grid-dark opacity-45 absolute inset-0 pointer-events-none" />
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="space-y-2 md:col-span-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold">
                <Award size={14} aria-hidden="true" />
                Level {level} · {progress.proficiencyLevel || "Beginner"}
              </span>
              <div className="flex items-baseline gap-3">
                <span className="font-display text-5xl font-extrabold text-white tabular-nums">
                  {totalXP}
                </span>
                <span className="text-sm font-medium text-indigo-200 uppercase tracking-wider">
                  Total XP
                </span>
              </div>
              <div className="max-w-md space-y-1.5 pt-1">
                <div className="flex justify-between text-xs text-slate-300 font-mono">
                  <span>Progress to Level {level + 1}</span>
                  <span>{xpIntoLevel} / 100 XP</span>
                </div>
                <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${xpIntoLevel}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-5 flex items-center justify-between md:flex-col md:items-start md:justify-center gap-2">
              <div className="inline-flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
                <Flame size={16} aria-hidden="true" />
                Current Streak (IST)
              </div>
              <div className="font-display text-4xl font-extrabold text-white tabular-nums">
                {progress.currentStreak || 0}{" "}
                <span className="text-base font-medium text-slate-300">
                  {progress.currentStreak === 1 ? "day" : "days"}
                </span>
              </div>
              <div className="text-xs text-slate-300">
                Longest: {progress.longestStreak || 0}{" "}
                {progress.longestStreak === 1 ? "day" : "days"}
              </div>
            </div>
          </div>
        </section>

        {/* Activity & Skills */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 card space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Activity Summary</h2>
            <ul className="divide-y divide-slate-200/80">
              {[
                { label: "Lessons completed", value: stats.lessonsCompleted || 0, icon: BookOpen },
                { label: "Flashcards reviewed", value: stats.flashcardsReviewed || 0, icon: Layers },
                { label: "Quizzes attempted", value: stats.quizzesAttempted || 0, icon: HelpCircle },
                { label: "AI chat messages", value: stats.roleplaySessions || 0, icon: MessageSquare },
                { label: "Photos / sketches", value: stats.objectsDetected || 0, icon: Camera },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label} className="py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-3 text-sm text-slate-700">
                      <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      {item.label}
                    </span>
                    <span className="font-display text-lg font-bold text-slate-900 tabular-nums">
                      {item.value}
                    </span>
                  </li>
                );
              })}
            </ul>

            {(progress.averageScores?.quiz > 0 || progress.averageScores?.roleplay > 0) && (
              <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-3 text-sm">
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                  <div className="text-xs text-slate-500 font-medium">Avg. quiz score</div>
                  <div className="font-display text-xl font-bold text-slate-900 mt-0.5">
                    {progress.averageScores.quiz || 0}%
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                  <div className="text-xs text-slate-500 font-medium">Avg. chat score</div>
                  <div className="font-display text-xl font-bold text-slate-900 mt-0.5">
                    {progress.averageScores.roleplay || 0}%
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 card space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">Skill Breakdown</h2>
            {skillEntries.length === 0 ? (
              <div className="py-10 text-center space-y-4 bg-slate-50 rounded-2xl border border-dashed border-slate-300 px-5">
                <p className="text-sm text-slate-600 max-w-sm mx-auto">
                  No skill scores recorded yet. Complete an AI chat, quiz, or flashcard review to build your real breakdown.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <Link to="/ai-coach" className="btn-primary">
                    Open AI Coach
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link to="/flashcards" className="btn-secondary">
                    Review Flashcards
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {skillEntries.map(([skill, val]) => (
                  <div key={skill} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-slate-800 capitalize">{skill}</span>
                      <span className="font-mono font-bold text-indigo-700 tabular-nums">
                        {val}%
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, Number(val)))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Mistake Log */}
        <section className="card space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900">Grammar Mistake Log</h2>
            <span className="badge-primary font-mono">{mistakes.length} logged</span>
          </div>

          {mistakes.length === 0 ? (
            <div className="py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 px-5 space-y-2">
              <AlertCircle size={24} className="text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {totalActivities === 0
                  ? "No practice messages yet. Corrections from AI Coach will appear here automatically."
                  : "No grammar mistakes logged yet. Keep practicing with AI Coach!"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {mistakes
                .slice()
                .reverse()
                .slice(0, 10)
                .map((m, i) => (
                  <div
                    key={`${m.error}-${i}`}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/90 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm"
                  >
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-1">
                        Original
                      </div>
                      <p className="text-slate-800">{m.error}</p>
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
                        Correction
                      </div>
                      <p className="font-semibold text-slate-900">{m.correction}</p>
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">
                        Explanation
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {m.explanation || "No explanation recorded."}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Progress;
