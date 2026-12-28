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
    doc.text(`Chat sessions: ${progress.stats?.roleplaySessions || 0}`, 26, 132);
    doc.text(`Objects translated: ${progress.stats?.objectsDetected || 0}`, 26, 142);

    doc.save("LinguaCoach_Progress_Report.pdf");
    toast.success("Report downloaded.");
  };

  if (loading) return <LoadingState message="Loading your progress..." />;
  if (error) return <ErrorState message={error} onRetry={fetchProgress} />;
  if (!progress) {
    return (
      <EmptyState
        title="No progress yet"
        message="Start a lesson, chat, or flashcard session to see your stats here."
        action={
          <Link to="/learn" className="btn-primary">
            Start learning
          </Link>
        }
      />
    );
  }

  const stats = progress.stats || {};
  const skills = progress.skills || {};
  const skillEntries = Object.entries(skills).filter(([, val]) => Number(val) > 0);
  const mistakes = Array.isArray(progress.pastMistakes) ? progress.pastMistakes : [];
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
            <h1 className="text-3xl font-bold text-slate-900">Your Progress</h1>
            <p className="text-sm text-slate-600">
              Real activity tracked for{" "}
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

        {/* Top Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card space-y-2">
            <div className="flex items-center justify-between text-sm font-medium text-slate-600">
              <span>Total XP</span>
              <Award size={20} className="text-indigo-600" aria-hidden="true" />
            </div>
            <div className="text-3xl font-bold text-slate-900">{progress.totalXP || 0}</div>
            <p className="text-sm text-slate-500">Level {progress.level || 1}</p>
          </div>

          <div className="card space-y-2">
            <div className="flex items-center justify-between text-sm font-medium text-slate-600">
              <span>Current Streak</span>
              <Flame size={20} className="text-emerald-600" aria-hidden="true" />
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {progress.currentStreak || 0}{" "}
              <span className="text-base font-medium text-slate-500">
                {progress.currentStreak === 1 ? "day" : "days"}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              Longest: {progress.longestStreak || 0}{" "}
              {progress.longestStreak === 1 ? "day" : "days"} (IST)
            </p>
          </div>

          <div className="card space-y-2">
            <div className="flex items-center justify-between text-sm font-medium text-slate-600">
              <span>Self-Selected Level</span>
              <BookOpen size={20} className="text-indigo-600" aria-hidden="true" />
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {progress.proficiencyLevel || "Beginner"}
            </div>
            <p className="text-sm text-slate-500">
              <Link to="/profile" className="text-indigo-600 hover:underline font-medium">
                Update in Profile
              </Link>
            </p>
          </div>
        </section>

        {/* Activity & Skills */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Activity Breakdown */}
          <div className="lg:col-span-5 card space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Activity Summary</h2>
            <ul className="divide-y divide-slate-200">
              {[
                { label: "Lessons completed", value: stats.lessonsCompleted || 0, icon: BookOpen },
                { label: "Flashcards reviewed", value: stats.flashcardsReviewed || 0, icon: Layers },
                { label: "Quizzes attempted", value: stats.quizzesAttempted || 0, icon: HelpCircle },
                { label: "AI chat messages", value: stats.roleplaySessions || 0, icon: MessageSquare },
                { label: "Photos / sketches analyzed", value: stats.objectsDetected || 0, icon: Camera },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label} className="py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2.5 text-sm text-slate-700">
                      <Icon size={16} className="text-slate-400" aria-hidden="true" />
                      {item.label}
                    </span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {item.value}
                    </span>
                  </li>
                );
              })}
            </ul>
            {(progress.averageScores?.quiz > 0 || progress.averageScores?.roleplay > 0) && (
              <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-3 text-sm">
                <div className="bg-slate-50 rounded-xl p-3">
                  <div className="text-slate-500">Avg. quiz score</div>
                  <div className="text-lg font-bold text-slate-900">
                    {progress.averageScores.quiz || 0}%
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3">
                  <div className="text-slate-500">Avg. chat score</div>
                  <div className="text-lg font-bold text-slate-900">
                    {progress.averageScores.roleplay || 0}%
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Skills */}
          <div className="lg:col-span-7 card space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Skill Breakdown</h2>
            {skillEntries.length === 0 ? (
              <div className="py-8 text-center space-y-3 bg-slate-50 rounded-xl border border-slate-200 px-4">
                <p className="text-sm text-slate-600">
                  No skill scores recorded yet. Complete an AI chat, quiz, or flashcard review to populate your skills.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link to="/ai-coach" className="btn-primary">
                    Open AI Coach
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
                      <span className="font-medium text-slate-700 capitalize">{skill}</span>
                      <span className="font-semibold text-slate-900 tabular-nums">{val}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, Number(val)))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Past Mistakes */}
        <section className="card space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Grammar Mistake Log</h2>
            <span className="text-sm text-slate-500">{mistakes.length} recorded</span>
          </div>

          {mistakes.length === 0 ? (
            <div className="py-8 text-center bg-slate-50 rounded-xl border border-slate-200 px-4 space-y-2">
              <AlertCircle size={22} className="text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm text-slate-600">
                {totalActivities === 0
                  ? "No practice messages yet. Grammar corrections from AI Coach will appear here automatically."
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
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm"
                  >
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-rose-700 mb-1">
                        Original
                      </div>
                      <p className="text-slate-800">{m.error}</p>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-1">
                        Correction
                      </div>
                      <p className="font-semibold text-slate-900">{m.correction}</p>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                        Explanation
                      </div>
                      <p className="text-slate-700">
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
