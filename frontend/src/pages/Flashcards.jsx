import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { RotateCw, RefreshCw, Volume2, ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "react-toastify";
import { api, getApiError } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LoadingState, ErrorState, EmptyState } from "../components/StateViews";

function Flashcards() {
  const { user, targetLanguage, syncStats } = useAuth();
  const isAdmin = user?.role === "admin";

  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const fetchCards = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(
        `/api/features/flashcards?lang=${encodeURIComponent(targetLanguage)}`
      );
      if (res.data?.success) {
        setCards(res.data.data || []);
        setCurrentIndex(0);
        setIsFlipped(false);
      }
    } catch (err) {
      setError(getApiError(err, "Could not load flashcards."));
    } finally {
      setLoading(false);
    }
  }, [targetLanguage]);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await api.delete(`/api/features/refresh?lang=${encodeURIComponent(targetLanguage)}`);
      await fetchCards();
      toast.success("Flashcards refreshed.");
    } catch (err) {
      toast.error(getApiError(err, "Only admins can refresh cached content."));
    } finally {
      setRegenerating(false);
    }
  };

  const handlePrev = useCallback(() => {
    if (cards.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
  }, [cards.length]);

  const handleNext = useCallback(() => {
    if (cards.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % cards.length);
  }, [cards.length]);

  const submitSRS = useCallback(
    async (quality) => {
      const card = cards[currentIndex];
      if (!card || submitting) return;

      setSubmitting(true);
      try {
        const res = await api.post("/api/features/flashcards/review", {
          cardId: card._id,
          quality,
        });
        if (res.data?.success && res.data.data) {
          const updated = res.data.data;
          setCards((prev) =>
            prev.map((c, idx) =>
              idx === currentIndex
                ? {
                    ...c,
                    repetitions: updated.repetitions,
                    easeFactor: updated.easeFactor,
                    interval: updated.interval,
                    nextReviewDate: updated.nextReviewDate,
                    status: updated.status,
                  }
                : c
            )
          );
          syncStats({
            totalXP: updated.totalXP,
            streak: updated.currentStreak,
          });
          toast.success(
            quality >= 3
              ? `Saved! Next review in ${updated.interval} ${updated.interval === 1 ? "day" : "days"}.`
              : "Scheduled to review again in 1 day."
          );
          handleNext();
        }
      } catch (err) {
        toast.error(getApiError(err, "Could not save review."));
      } finally {
        setSubmitting(false);
      }
    },
    [cards, currentIndex, submitting, syncStats, handleNext]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!cards.length) return;

      if (e.key === " " || e.key === "Enter") {
        if (tag !== "BUTTON") {
          e.preventDefault();
          setIsFlipped((prev) => !prev);
        }
      } else if (e.key === "1") {
        submitSRS(1);
      } else if (e.key === "2") {
        submitSRS(3);
      } else if (e.key === "3") {
        submitSRS(5);
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cards.length, submitSRS, handlePrev, handleNext]);

  const speak = (text, e) => {
    e?.stopPropagation();
    if ("speechSynthesis" in window && text) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };

  if (loading) return <LoadingState message={`Loading ${targetLanguage} flashcards...`} />;
  if (error) return <ErrorState message={error} onRetry={fetchCards} />;
  if (!cards.length) {
    return (
      <div className="page-shell">
        <EmptyState
          title="No flashcards yet"
          message={`No flashcards were found for ${targetLanguage}.`}
          action={
            <button type="button" onClick={fetchCards} className="btn-primary">
              Retry
            </button>
          }
        />
      </div>
    );
  }

  const currentCard = cards[currentIndex];
  const deckPct = Math.round(((currentIndex + 1) / cards.length) * 100);

  return (
    <div className="page-shell">
      <div className="page-container max-w-2xl space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              Flashcards
            </h1>
            <p className="text-sm text-slate-600">
              Card <strong className="font-mono text-slate-900">{currentIndex + 1}</strong> of{" "}
              <strong className="font-mono text-slate-900">{cards.length}</strong> · Server-side SM-2
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher id="flashcards-language-switcher" />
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

        {/* Progress Track */}
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${deckPct}%` }}
          />
        </div>

        {/* 3D Tactile Flip Card */}
        <div style={{ perspective: "1400px" }}>
          <motion.button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            style={{ transformStyle: "preserve-3d" }}
            aria-label={isFlipped ? "Show front of flashcard" : "Show back of flashcard"}
            aria-pressed={isFlipped}
            className="relative w-full h-[300px] sm:h-[340px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 rounded-3xl"
          >
            {/* Front Face */}
            <div
              style={{ backfaceVisibility: "hidden" }}
              className="absolute inset-0 rounded-3xl bg-white border-2 border-slate-200 hover:border-indigo-300 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.16)] p-8 flex flex-col items-center justify-between text-center"
            >
              <div className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                <span>{targetLanguage}</span>
                <span>{currentCard.category || "Vocabulary"}</span>
              </div>

              <div className="space-y-2">
                <div className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 break-words">
                  {currentCard.word}
                </div>
                {currentCard.pronunciation && (
                  <div className="text-sm font-mono text-indigo-600">
                    /{currentCard.pronunciation}/
                  </div>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <RotateCw size={14} aria-hidden="true" />
                <span>Click card or press Space to reveal meaning</span>
              </div>
            </div>

            {/* Back Face */}
            <div
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              className="absolute inset-0 rounded-3xl bg-dark-panel text-white border-2 border-indigo-500/60 shadow-[0_24px_60px_-20px_rgba(79,70,229,0.45)] p-8 flex flex-col items-center justify-between text-center overflow-hidden"
            >
              <div className="bg-grid-dark opacity-40 absolute inset-0 pointer-events-none" />
              <div className="relative z-10 w-full flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-indigo-200">
                <span>Meaning</span>
                <span className="capitalize">{currentCard.status || "new"}</span>
              </div>

              <div className="relative z-10 space-y-2">
                <div className="font-display text-3xl sm:text-5xl font-extrabold text-white break-words">
                  {currentCard.translation}
                </div>
                {currentCard.pronunciation && (
                  <div className="text-sm font-mono text-emerald-300">
                    /{currentCard.pronunciation}/
                  </div>
                )}
              </div>

              <div className="relative z-10 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-200">
                <RotateCw size={14} aria-hidden="true" />
                <span>Rate how well you remembered below</span>
              </div>
            </div>
          </motion.button>
        </div>

        {/* Navigation & Audio */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrev}
            className="btn-secondary !py-2 !px-3.5"
            aria-label="Previous card"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Prev
          </button>

          <button
            type="button"
            onClick={(e) => speak(currentCard.word, e)}
            className="btn-secondary !py-2 !px-4"
            aria-label="Listen to pronunciation"
          >
            <Volume2 size={16} aria-hidden="true" />
            Listen
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="btn-secondary !py-2 !px-3.5"
            aria-label="Next card"
          >
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        {/* SM-2 Rating Dock */}
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-slate-900">How well did you remember it?</span>
            <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
              Reps: {currentCard.repetitions || 0} · Ease:{" "}
              {Number(currentCard.easeFactor || 2.5).toFixed(2)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitSRS(1)}
              className="py-3.5 px-2 rounded-xl border-2 border-rose-200 bg-rose-50/80 hover:bg-rose-100 hover:border-rose-300 text-rose-800 text-sm font-bold transition cursor-pointer disabled:opacity-50"
            >
              <div>Hard</div>
              <div className="text-xs font-medium text-rose-700 mt-0.5">Retry in 1d</div>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitSRS(3)}
              className="py-3.5 px-2 rounded-xl border-2 border-amber-200 bg-amber-50/80 hover:bg-amber-100 hover:border-amber-300 text-amber-900 text-sm font-bold transition cursor-pointer disabled:opacity-50"
            >
              <div>Good</div>
              <div className="text-xs font-medium text-amber-800 mt-0.5">Standard step</div>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitSRS(5)}
              className="py-3.5 px-2 rounded-xl border-2 border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 hover:border-emerald-300 text-emerald-900 text-sm font-bold transition cursor-pointer disabled:opacity-50"
            >
              <div>Easy</div>
              <div className="text-xs font-medium text-emerald-800 mt-0.5">Longer gap</div>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd-chip">Space</kbd> Flip
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd-chip">1</kbd> Hard
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd-chip">2</kbd> Good
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd-chip">3</kbd> Easy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd-chip">←</kbd>
              <kbd className="kbd-chip">→</kbd> Navigate
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Flashcards;
