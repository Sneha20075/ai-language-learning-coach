import { useState, useEffect, useCallback } from "react";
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
        // SM-2 schedule is validated and computed strictly on the server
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

  // Keyboard support: Space/Enter flip, 1/2/3 rate, ArrowLeft/ArrowRight navigate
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

  return (
    <div className="page-shell">
      <div className="page-container max-w-2xl space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-slate-900">Flashcards</h1>
            <p className="text-sm text-slate-600">
              Card {currentIndex + 1} of {cards.length} · Server-side SM-2 scheduling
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

        {/* Accessible Flip Card */}
        <button
          type="button"
          onClick={() => setIsFlipped((prev) => !prev)}
          aria-label={isFlipped ? "Show front of flashcard" : "Show back of flashcard"}
          aria-pressed={isFlipped}
          className={`w-full min-h-[280px] sm:min-h-[320px] rounded-3xl border-2 p-8 flex flex-col items-center justify-center text-center gap-4 shadow-sm transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
            isFlipped
              ? "bg-indigo-600 border-indigo-600 text-white"
              : "bg-white border-slate-200 hover:border-indigo-300 text-slate-900"
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-80">
            <span>{isFlipped ? "Meaning" : targetLanguage}</span>
            {currentCard.category && (
              <>
                <span>•</span>
                <span>{currentCard.category}</span>
              </>
            )}
          </div>

          <div className="text-3xl sm:text-5xl font-bold break-words max-w-full">
            {isFlipped ? currentCard.translation : currentCard.word}
          </div>

          {currentCard.pronunciation && (
            <div className={`text-sm ${isFlipped ? "text-indigo-100" : "text-slate-600"}`}>
              /{currentCard.pronunciation}/
            </div>
          )}

          <div className="flex items-center gap-2 pt-2 text-xs font-medium opacity-80">
            <RotateCw size={14} aria-hidden="true" />
            <span>Click or press Space to flip</span>
          </div>
        </button>

        {/* Audio & Nav Row */}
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

        {/* SM-2 Rating Controls */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-800">How well did you remember it?</span>
            <span className="text-xs text-slate-500">
              Reps: {currentCard.repetitions || 0} · Ease:{" "}
              {Number(currentCard.easeFactor || 2.5).toFixed(2)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitSRS(1)}
              className="py-3 px-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <div>Hard (1)</div>
              <div className="text-xs font-normal">Retry in 1d</div>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitSRS(3)}
              className="py-3 px-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <div>Good (2)</div>
              <div className="text-xs font-normal">Normal step</div>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitSRS(5)}
              className="py-3 px-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <div>Easy (3)</div>
              <div className="text-xs font-normal">Longer gap</div>
            </button>
          </div>
          <p className="text-xs text-slate-500 text-center">
            Keyboard shortcuts: Space to flip · 1 Hard · 2 Good · 3 Easy · Arrow keys to move
          </p>
        </div>
      </div>
    </div>
  );
}

export default Flashcards;
