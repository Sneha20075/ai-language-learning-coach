import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, ArrowRight, RefreshCw, Trophy, Sparkles } from "lucide-react";
import { toast } from "react-toastify";
import { api, getApiError } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LoadingState, ErrorState, EmptyState } from "../components/StateViews";

function Quiz() {
  const { user, targetLanguage, syncStats } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const fetchQuiz = useCallback(async () => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await api.get(`/api/features/quiz?lang=${encodeURIComponent(targetLanguage)}`);
      if (res.data?.success && res.data.data) {
        setQuiz(res.data.data);
        setCurrentQIndex(0);
        setAnswers([]);
        setSelectedOption(null);
        setIsAnswered(false);
      } else {
        setQuiz(null);
      }
    } catch (err) {
      setError(getApiError(err, "Could not load quiz."));
    } finally {
      setLoading(false);
    }
  }, [targetLanguage]);

  useEffect(() => {
    fetchQuiz();
  }, [fetchQuiz]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await api.delete(`/api/features/refresh?lang=${encodeURIComponent(targetLanguage)}`);
      await fetchQuiz();
      toast.success("Quiz refreshed.");
    } catch (err) {
      toast.error(getApiError(err, "Only admins can refresh cached content."));
    } finally {
      setRegenerating(false);
    }
  };

  const handleSelect = (option) => {
    if (isAnswered) return;
    setSelectedOption(option);
    setIsAnswered(true);
    setAnswers((prev) => {
      const next = [...prev];
      next[currentQIndex] = option;
      return next;
    });
  };

  const handleNext = async () => {
    if (currentQIndex < quiz.questions.length - 1) {
      setCurrentQIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/api/features/quiz/submit", {
        quizId: quiz._id,
        answers,
      });
      if (res.data?.success && res.data.data) {
        setResult(res.data.data);
        syncStats({
          totalXP: res.data.data.totalXP,
          streak: res.data.data.currentStreak,
        });
      }
    } catch (err) {
      toast.error(getApiError(err, "Could not save quiz result."));
      const localScore = quiz.questions.reduce(
        (acc, q, i) => acc + (answers[i] === q.correctAnswer ? 1 : 0),
        0
      );
      setResult({
        score: localScore,
        total: quiz.questions.length,
        percentage: Math.round((localScore / quiz.questions.length) * 100),
        xpEarned: 0,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message={`Loading ${targetLanguage} quiz...`} />;
  if (error) return <ErrorState message={error} onRetry={fetchQuiz} />;
  if (!quiz || !quiz.questions?.length) {
    return (
      <div className="page-shell">
        <EmptyState
          title="No quiz available"
          message={`No quiz could be loaded for ${targetLanguage}.`}
          action={
            <button type="button" onClick={fetchQuiz} className="btn-primary">
              Retry
            </button>
          }
        />
      </div>
    );
  }

  if (result) {
    return (
      <div className="page-shell flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card max-w-lg w-full text-center space-y-6 p-8 sm:p-10"
        >
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
            <Trophy size={32} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-extrabold text-slate-900">Quiz complete</h1>
            <p className="text-sm text-slate-600">{quiz.title}</p>
          </div>
          <div className="font-display text-6xl font-extrabold text-indigo-600">
            {result.percentage}%
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <div className="text-slate-500">Score</div>
              <div className="font-display text-xl font-bold text-slate-900 mt-0.5">
                {result.score} / {result.total}
              </div>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200">
              <div className="text-emerald-700">XP Earned</div>
              <div className="font-display text-xl font-bold text-emerald-800 mt-0.5">
                +{result.xpEarned}
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button type="button" onClick={fetchQuiz} className="btn-secondary">
              <RefreshCw size={16} aria-hidden="true" />
              Retake quiz
            </button>
            <button
              type="button"
              onClick={() => navigate("/progress")}
              className="btn-primary"
            >
              View progress
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentQ = quiz.questions[currentQIndex];
  const progressPct = Math.round(((currentQIndex + 1) / quiz.questions.length) * 100);

  return (
    <div className="page-shell">
      <div className="page-container max-w-2xl space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="badge-primary">
              <Sparkles size={13} aria-hidden="true" />
              {quiz.level} Assessment
            </span>
            <h1 className="font-display text-3xl font-bold text-slate-900">{quiz.title}</h1>
            <p className="text-sm text-slate-600">
              Question <strong className="font-mono text-slate-900">{currentQIndex + 1}</strong> of{" "}
              <strong className="font-mono text-slate-900">{quiz.questions.length}</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher id="quiz-language-switcher" />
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

        <div
          className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <motion.div
          key={currentQIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6 sm:p-8 space-y-6"
        >
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
            {currentQ.questionText}
          </h2>

          <div className="space-y-3">
            {currentQ.options.map((opt, optIdx) => {
              const isCorrect = opt === currentQ.correctAnswer;
              const isChosen = opt === selectedOption;
              let style =
                "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-indigo-300";
              let badgeStyle = "bg-slate-100 text-slate-600";
              let Icon = null;

              if (isAnswered) {
                if (isCorrect) {
                  style = "bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold";
                  badgeStyle = "bg-emerald-600 text-white";
                  Icon = <CheckCircle2 size={20} className="text-emerald-600 shrink-0" aria-hidden="true" />;
                } else if (isChosen) {
                  style = "bg-rose-50 border-rose-500 text-rose-950 font-semibold";
                  badgeStyle = "bg-rose-600 text-white";
                  Icon = <XCircle size={20} className="text-rose-600 shrink-0" aria-hidden="true" />;
                } else {
                  style = "bg-slate-50 border-slate-200 text-slate-500";
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelect(opt)}
                  className={`w-full text-left px-4 py-3.5 rounded-2xl border-2 text-sm sm:text-base flex items-center justify-between gap-3 transition cursor-pointer disabled:cursor-default ${style}`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${badgeStyle}`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{opt}</span>
                  </span>
                  {Icon}
                </button>
              );
            })}
          </div>

          {isAnswered && currentQ.explanation && (
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200/80 text-sm text-slate-800 leading-relaxed">
              <strong className="text-indigo-800">Explanation: </strong>
              {currentQ.explanation}
            </div>
          )}

          {isAnswered && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={handleNext}
                className="btn-primary px-6 py-3"
              >
                {submitting
                  ? "Saving..."
                  : currentQIndex === quiz.questions.length - 1
                  ? "Finish quiz"
                  : "Next question"}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default Quiz;
