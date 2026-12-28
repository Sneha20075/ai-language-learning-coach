import { useState, useEffect, useCallback } from "react";
import {
  BookOpen,
  RefreshCw,
  CheckCircle2,
  MessageCircle,
  Volume2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "react-toastify";
import { api, getApiError } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LoadingState, ErrorState, EmptyState } from "../components/StateViews";

function Learn() {
  const { user, targetLanguage, syncStats } = useAuth();
  const isAdmin = user?.role === "admin";

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [synced, setSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const fetchLesson = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/api/features/lesson?lang=${encodeURIComponent(targetLanguage)}`);
      if (res.data?.success && res.data.data) {
        setLesson(res.data.data);
        setSelectedAnswers({});
        setSynced(false);
      } else {
        setLesson(null);
      }
    } catch (err) {
      setError(getApiError(err, "Could not load lesson."));
    } finally {
      setLoading(false);
    }
  }, [targetLanguage]);

  useEffect(() => {
    fetchLesson();
  }, [fetchLesson]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await api.delete(`/api/features/refresh?lang=${encodeURIComponent(targetLanguage)}`);
      await fetchLesson();
      toast.success("Lesson refreshed.");
    } catch (err) {
      toast.error(getApiError(err, "Only admins can refresh cached content."));
    } finally {
      setRegenerating(false);
    }
  };

  const handleCompleteLesson = async () => {
    if (!lesson) return;
    setSyncing(true);
    try {
      const res = await api.post("/api/features/lessons/complete", {
        lessonId: lesson._id,
        score: 100,
      });
      if (res.data?.success) {
        setSynced(true);
        syncStats({
          totalXP: res.data.totalXP,
          streak: res.data.currentStreak,
        });
        toast.success(res.data.message || "Lesson progress saved.");
      }
    } catch (err) {
      toast.error(getApiError(err, "Could not save lesson progress."));
    } finally {
      setSyncing(false);
    }
  };

  const speak = (text) => {
    if ("speechSynthesis" in window && text) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };

  if (loading) return <LoadingState message={`Loading ${targetLanguage} lesson...`} />;
  if (error) return <ErrorState message={error} onRetry={fetchLesson} />;
  if (!lesson) {
    return (
      <div className="page-shell">
        <EmptyState
          title="No lesson available"
          message={`No lesson could be loaded for ${targetLanguage}.`}
          action={
            <button type="button" onClick={fetchLesson} className="btn-primary">
              Retry
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-container space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="badge-primary">
              <Sparkles size={13} aria-hidden="true" />
              Daily Lesson · {lesson.level}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              {lesson.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              {lesson.content}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher id="learn-language-switcher" />
            {isAdmin && (
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={regenerating}
                className="btn-secondary"
              >
                <RefreshCw
                  size={16}
                  className={regenerating ? "animate-spin" : ""}
                  aria-hidden="true"
                />
                Refresh
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            {lesson.wordOfTheDay?.word && (
              <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-6 relative overflow-hidden shadow-[0_18px_40px_-16px_rgba(79,70,229,0.55)]">
                <div className="bg-grid-dark opacity-40 absolute inset-0 pointer-events-none" />
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                      Word of the Day
                    </span>
                    <button
                      type="button"
                      onClick={() => speak(lesson.wordOfTheDay.word)}
                      className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
                      aria-label="Listen to word of the day"
                    >
                      <Volume2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <div>
                    <div className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                      {lesson.wordOfTheDay.word}
                    </div>
                    {lesson.wordOfTheDay.pronunciation && (
                      <div className="text-sm font-mono text-indigo-200 mt-1">
                        /{lesson.wordOfTheDay.pronunciation}/
                      </div>
                    )}
                  </div>
                  <div className="pt-4 border-t border-white/15">
                    <div className="text-xs text-indigo-200 uppercase tracking-wide font-semibold">
                      Meaning
                    </div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {lesson.wordOfTheDay.translation}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {lesson.grammarTip?.title && (
              <div className="card space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-indigo-600 text-xs font-bold uppercase tracking-wider">
                  <BookOpen size={15} aria-hidden="true" />
                  Grammar Tip
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {lesson.grammarTip.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lesson.grammarTip.explanation}
                </p>
              </div>
            )}

            {lesson.vocabulary?.length > 0 && (
              <div className="card space-y-3">
                <h2 className="font-display text-base font-bold text-slate-900">Key Vocabulary</h2>
                <ul className="divide-y divide-slate-200/80 text-sm">
                  {lesson.vocabulary.map((v, idx) => (
                    <li key={idx} className="py-2.5 flex items-center justify-between gap-3">
                      <span className="font-semibold text-slate-900">{v.word}</span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-medium text-xs sm:text-sm text-right">
                        {v.translation}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-8 space-y-6">
            {lesson.practiceDialogue?.length > 0 && (
              <div className="card space-y-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <MessageCircle size={19} aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Practice Dialogue
                  </h2>
                </div>
                <div className="space-y-3">
                  {lesson.practiceDialogue.map((line, i) => {
                    const isEven = i % 2 === 0;
                    return (
                      <div
                        key={i}
                        className={`p-4 rounded-2xl border max-w-[92%] sm:max-w-[85%] space-y-1.5 ${
                          isEven
                            ? "bg-slate-50 border-slate-200 rounded-tl-sm mr-auto"
                            : "bg-indigo-50 border-indigo-200/90 rounded-tr-sm ml-auto"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                            Speaker {line.speaker}
                          </span>
                          <button
                            type="button"
                            onClick={() => speak(line.text)}
                            className="p-1 rounded-lg text-slate-500 hover:bg-white hover:text-indigo-600 cursor-pointer transition"
                            aria-label={`Listen to speaker ${line.speaker}`}
                          >
                            <Volume2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                        <p className="text-base font-semibold text-slate-900">{line.text}</p>
                        <p className="text-sm text-slate-600">{line.translation}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {lesson.miniQuiz?.length > 0 && (
              <div className="card space-y-6">
                <h2 className="font-display text-lg font-bold text-slate-900">Quick Check</h2>
                <div className="space-y-6">
                  {lesson.miniQuiz.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-3">
                      <p className="text-sm sm:text-base font-semibold text-slate-900">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-100 text-slate-700 font-mono text-xs mr-2">
                          {qIdx + 1}
                        </span>
                        {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt) => {
                          const chosen = selectedAnswers[qIdx] === opt;
                          const correct = opt === q.correctAnswer;
                          let style =
                            "bg-white border-slate-300 text-slate-800 hover:bg-slate-50 hover:border-indigo-300";
                          if (chosen) {
                            style = correct
                              ? "bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold"
                              : "bg-rose-50 border-rose-500 text-rose-900 font-semibold";
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setSelectedAnswers((prev) => ({ ...prev, [qIdx]: opt }));
                                if (correct) toast.success("Correct!");
                              }}
                              className={`text-left px-4 py-3 rounded-xl border text-sm transition cursor-pointer ${style}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Complete Lesson Banner */}
            <div className="rounded-2xl bg-dark-panel text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-white">Finished reading?</h3>
                <p className="text-sm text-slate-300">
                  Mark complete to earn +20 XP (first completion) and update your IST streak.
                </p>
              </div>
              {synced ? (
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-sm font-semibold shrink-0">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Completed
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleCompleteLesson}
                  disabled={syncing}
                  className="btn-accent shrink-0"
                >
                  {syncing ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  )}
                  Mark complete
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Learn;
