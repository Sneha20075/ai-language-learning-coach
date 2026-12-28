import { useState, useEffect, useCallback } from "react";
import { BookOpen, RefreshCw, CheckCircle2, MessageCircle, Volume2, Loader2 } from "lucide-react";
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
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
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
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="badge-primary">Daily Lesson · {lesson.level}</span>
            <h1 className="text-3xl font-bold text-slate-900">{lesson.title}</h1>
            <p className="text-sm text-slate-600 max-w-2xl">{lesson.content}</p>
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
          {/* Left Column */}
          <div className="lg:col-span-4 space-y-5">
            {lesson.wordOfTheDay?.word && (
              <div className="card bg-indigo-600 text-white border-indigo-600 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-indigo-100">
                    Word of the Day
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(lesson.wordOfTheDay.word)}
                    className="p-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white cursor-pointer"
                    aria-label="Listen to word of the day"
                  >
                    <Volume2 size={16} aria-hidden="true" />
                  </button>
                </div>
                <div className="text-3xl font-bold text-white">{lesson.wordOfTheDay.word}</div>
                {lesson.wordOfTheDay.pronunciation && (
                  <div className="text-sm text-indigo-100">
                    /{lesson.wordOfTheDay.pronunciation}/
                  </div>
                )}
                <div className="pt-3 border-t border-indigo-400/60">
                  <div className="text-xs text-indigo-100">Meaning</div>
                  <div className="text-lg font-semibold text-white">
                    {lesson.wordOfTheDay.translation}
                  </div>
                </div>
              </div>
            )}

            {lesson.grammarTip?.title && (
              <div className="card space-y-2.5">
                <div className="flex items-center gap-2 text-indigo-600 text-xs font-semibold uppercase tracking-wide">
                  <BookOpen size={15} aria-hidden="true" />
                  Grammar Tip
                </div>
                <h2 className="text-lg font-bold text-slate-900">{lesson.grammarTip.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lesson.grammarTip.explanation}
                </p>
              </div>
            )}

            {lesson.vocabulary?.length > 0 && (
              <div className="card space-y-3">
                <h2 className="text-base font-bold text-slate-900">Key Vocabulary</h2>
                <ul className="divide-y divide-slate-200 text-sm">
                  {lesson.vocabulary.map((v, idx) => (
                    <li key={idx} className="py-2.5 flex items-center justify-between gap-3">
                      <span className="font-semibold text-slate-900">{v.word}</span>
                      <span className="text-slate-600 text-right">{v.translation}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="lg:col-span-8 space-y-6">
            {lesson.practiceDialogue?.length > 0 && (
              <div className="card space-y-5">
                <div className="flex items-center gap-2.5">
                  <MessageCircle size={20} className="text-indigo-600" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-slate-900">Practice Dialogue</h2>
                </div>
                <div className="space-y-3">
                  {lesson.practiceDialogue.map((line, i) => {
                    const isEven = i % 2 === 0;
                    return (
                      <div
                        key={i}
                        className={`p-4 rounded-2xl border max-w-[90%] space-y-1 ${
                          isEven
                            ? "bg-slate-50 border-slate-200 mr-auto"
                            : "bg-indigo-50 border-indigo-200 ml-auto"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-slate-500">
                            Speaker {line.speaker}
                          </span>
                          <button
                            type="button"
                            onClick={() => speak(line.text)}
                            className="text-slate-500 hover:text-indigo-600 cursor-pointer"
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
                <h2 className="text-lg font-bold text-slate-900">Quick Check</h2>
                <div className="space-y-6">
                  {lesson.miniQuiz.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-3">
                      <p className="text-sm sm:text-base font-semibold text-slate-900">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt) => {
                          const chosen = selectedAnswers[qIdx] === opt;
                          const correct = opt === q.correctAnswer;
                          let style = "bg-white border-slate-300 text-slate-800 hover:bg-slate-50";
                          if (chosen) {
                            style = correct
                              ? "bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold"
                              : "bg-rose-50 border-rose-500 text-rose-800 font-semibold";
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

            {/* Complete Lesson Footer */}
            <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Finished reading?</h3>
                <p className="text-sm text-slate-600">
                  Mark this lesson complete to earn +20 XP (first completion) and update your streak.
                </p>
              </div>
              {synced ? (
                <span className="badge-accent py-2 px-4 text-sm">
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
