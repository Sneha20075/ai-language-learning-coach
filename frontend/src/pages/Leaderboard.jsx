import { useState, useEffect, useCallback } from "react";
import { Trophy, Flame, Award } from "lucide-react";
import { api, getApiError } from "../utils/api";
import { LoadingState, ErrorState, EmptyState } from "../components/StateViews";

function getInitials(name = "Learner") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
}

const RANK_STYLES = [
  "bg-indigo-50 border-indigo-300 ring-1 ring-indigo-200",
  "bg-white border-slate-200",
  "bg-white border-slate-200",
];

const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/features/leaderboard");
      if (res.data?.success) {
        setLeaderboard(res.data.data || []);
      }
    } catch (err) {
      setError(getApiError(err, "Could not load leaderboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  if (loading) return <LoadingState message="Loading leaderboard..." />;
  if (error) return <ErrorState message={error} onRetry={fetchLeaderboard} />;
  if (leaderboard.length === 0) {
    return (
      <div className="page-shell">
        <EmptyState
          title="No learners ranked yet"
          message="Create an account and complete a lesson, quiz, or flashcard review to appear here."
        />
      </div>
    );
  }

  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="page-shell">
      <div className="page-container max-w-4xl space-y-8">
        {/* Header Banner */}
        <header className="rounded-3xl bg-dark-panel text-white p-7 sm:p-9 relative overflow-hidden flex items-center justify-between gap-4">
          <div className="bg-grid-dark opacity-45 absolute inset-0 pointer-events-none" />
          <div className="relative z-10 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold">
              <Trophy size={13} aria-hidden="true" />
              Live Rankings
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              Leaderboard
            </h1>
            <p className="text-sm text-slate-300">
              Real learners ranked by total XP stored in MongoDB.
            </p>
          </div>
          <div className="relative z-10 hidden sm:flex w-14 h-14 rounded-2xl bg-white/10 border border-white/15 text-amber-300 items-center justify-center shrink-0">
            <Award size={28} aria-hidden="true" />
          </div>
        </header>

        {/* Top Podium (only real entries from DB) */}
        {topThree.length > 0 && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {topThree.map((entry, idx) => (
              <div
                key={entry._id || idx}
                className={`rounded-2xl border p-6 text-center space-y-3 shadow-sm ${
                  RANK_STYLES[idx] || "bg-white border-slate-200"
                }`}
              >
                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold">
                  #{idx + 1}
                </span>
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-display text-lg font-bold flex items-center justify-center mx-auto shadow-sm">
                  {getInitials(entry.name)}
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 truncate">
                    {entry.name}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {entry.targetLanguage || "—"} · Lv. {entry.level || 1}
                  </p>
                </div>
                <div className="font-display text-2xl font-extrabold text-indigo-700 tabular-nums">
                  {entry.totalXP || 0}{" "}
                  <span className="text-xs font-semibold text-slate-500">XP</span>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Full Table */}
        <section className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <th className="py-3.5 px-4 sm:px-6">Rank</th>
                  <th className="py-3.5 px-4 sm:px-6">Learner</th>
                  <th className="py-3.5 px-4 sm:px-6 hidden sm:table-cell">Language</th>
                  <th className="py-3.5 px-4 sm:px-6">Streak</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-sm">
                {leaderboard.map((entry, idx) => (
                  <tr key={entry._id || idx} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 px-4 sm:px-6 font-mono font-bold text-slate-700 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-4 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(entry.name)}
                        </span>
                        <div>
                          <div className="font-semibold text-slate-900">{entry.name}</div>
                          <div className="text-xs text-slate-500">Level {entry.level || 1}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 sm:px-6 text-slate-600 hidden sm:table-cell">
                      {entry.targetLanguage || "—"}
                    </td>
                    <td className="py-4 px-4 sm:px-6">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-xs font-mono font-semibold tabular-nums">
                        <Flame size={13} aria-hidden="true" />
                        {entry.streak || 0}d
                      </span>
                    </td>
                    <td className="py-4 px-4 sm:px-6 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {entry.totalXP || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Leaderboard;
