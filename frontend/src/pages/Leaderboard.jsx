import { useState, useEffect, useCallback } from "react";
import { Trophy, Flame } from "lucide-react";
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
          message="Create an account and complete a lesson or flashcard review to appear on the leaderboard."
        />
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-container max-w-4xl space-y-8">
        <header className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-slate-900">Leaderboard</h1>
            <p className="text-sm text-slate-600">
              Learners ranked by total XP stored in the database.
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Trophy size={22} aria-hidden="true" />
          </div>
        </header>

        <div className="card p-0 overflow-hidden">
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
              <tbody className="divide-y divide-slate-200 text-sm">
                {leaderboard.map((entry, idx) => (
                  <tr key={entry._id || idx} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-4 sm:px-6 font-bold text-slate-700 tabular-nums">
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
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium tabular-nums">
                        <Flame size={15} aria-hidden="true" />
                        {entry.streak || 0}d
                      </span>
                    </td>
                    <td className="py-4 px-4 sm:px-6 text-right font-bold text-slate-900 tabular-nums">
                      {entry.totalXP || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
