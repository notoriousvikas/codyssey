import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Search,
  Swords,
  Trophy,
} from "lucide-react";
import { arenaService } from "../services/arenaService";
import { dashboardService } from "../services/dashboardService";
import type {
  LeaderboardEntry,
  ProblemListItem,
  SubmissionRecord,
} from "../types/api";
import { DifficultyBadge } from "../components/common/DifficultyBadge";

const TOPICS = [
  "Arrays",
  "Strings",
  "Hash Maps",
  "Linked Lists",
  "Stacks and Queues",
  "Binary Search",
  "Sorting",
  "Two Pointers",
  "Sliding Window",
  "Recursion",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Greedy Algorithms",
  "Backtracking",
];

export const CodingArenaPage: React.FC = () => {
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [language, setLanguage] = useState("");
  const [topic, setTopic] = useState("");
  const [status, setStatus] = useState("");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [sideTab, setSideTab] = useState<"leaderboard" | "submissions">("leaderboard");

  const loadProblems = () => {
    setLoading(true);
    arenaService
      .listProblems({
        search,
        difficulty,
        language,
        topic,
        status,
        bookmarked_only: bookmarkedOnly,
        page_size: 50,
      })
      .then((res) => setProblems(res.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProblems();
  }, [difficulty, language, topic, status, bookmarkedOnly]);

  useEffect(() => {
    dashboardService.getLeaderboard().then(setLeaderboard).catch(() => {});
    arenaService.listSubmissions().then(setSubmissions).catch(() => {});
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadProblems();
  };

  const handleBookmark = async (e: React.MouseEvent, problemId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await arenaService.toggleBookmark(problemId);
    setProblems((prev) =>
      prev.map((p) => (p.id === problemId ? { ...p, bookmarked: res.bookmarked } : p))
    );
  };

  const daily = problems.find((p) => p.is_daily_challenge) || problems[0];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header & Daily Challenge */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-500 text-xs font-mono uppercase tracking-wider mb-1">
            <Swords className="w-4 h-4" />
            <span>Coding Arena</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Algorithmic Challenges</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Practice data structures & algorithms with an isolated multi-language judge.
          </p>
        </div>

        {daily && (
          <Link
            to={`/arena/${daily.slug}`}
            className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/5 dark:bg-indigo-950/20 hover:border-indigo-500/60 transition-colors flex items-center gap-4 min-w-[280px]"
          >
            <div className="w-10 h-10 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-mono uppercase text-indigo-400">
                Daily Challenge · +{daily.xp_reward} XP
              </div>
              <div className="text-sm font-semibold truncate">{daily.title}</div>
            </div>
            <DifficultyBadge difficulty={daily.difficulty} />
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search problems or topics..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] focus:outline-none focus:border-indigo-500"
            />
          </form>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
          >
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
          >
            <option value="">All Languages</option>
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
            <option value="java">Java</option>
            <option value="cpp">C++</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
          >
            <option value="">All Status</option>
            <option value="solved">Solved</option>
            <option value="attempted">Attempted</option>
            <option value="unsolved">Unsolved</option>
          </select>

          <button
            type="button"
            onClick={() => setBookmarkedOnly((b) => !b)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-colors ${
              bookmarkedOnly
                ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                : "border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Bookmarked</span>
          </button>
        </div>

        {/* Topic Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setTopic("")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium shrink-0 transition-colors ${
              topic === ""
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            All Topics
          </button>
          {TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(topic === t ? "" : t)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium shrink-0 transition-colors ${
                topic === t
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Problem List + Leaderboard/Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-mono uppercase text-slate-500">
                <th className="py-3 px-4 w-12">Status</th>
                <th className="py-3 px-4">Problem</th>
                <th className="py-3 px-4">Difficulty</th>
                <th className="py-3 px-4 hidden sm:table-cell">Acceptance</th>
                <th className="py-3 px-4 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Loading challenges...
                  </td>
                </tr>
              ) : problems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No problems match your filters.
                  </td>
                </tr>
              ) : (
                problems.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      {p.status === "solved" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : p.status === "attempted" ? (
                        <Clock className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400/50" />
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/arena/${p.slug}`}
                        className="font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-500 transition-colors"
                      >
                        {p.number}. {p.title}
                      </Link>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {p.topics.map((t) => (
                          <span
                            key={t}
                            className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <DifficultyBadge difficulty={p.difficulty} />
                    </td>
                    <td className="py-3.5 px-4 hidden sm:table-cell font-mono text-xs text-slate-500">
                      {p.acceptance_rate}%
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => handleBookmark(e, p.id)}
                        className={`p-1.5 rounded-md transition-colors ${
                          p.bookmarked
                            ? "text-amber-500 bg-amber-500/10"
                            : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        }`}
                        title={p.bookmarked ? "Remove bookmark" : "Bookmark problem"}
                      >
                        <Bookmark className={`w-4 h-4 ${p.bookmarked ? "fill-current" : ""}`} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Right Column: Leaderboard & Recent Submissions */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] flex flex-col overflow-hidden h-fit">
          <div className="flex border-b border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setSideTab("leaderboard")}
              className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                sideTab === "leaderboard"
                  ? "border-indigo-500 text-indigo-500"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Leaderboard</span>
            </button>
            <button
              onClick={() => setSideTab("submissions")}
              className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                sideTab === "submissions"
                  ? "border-indigo-500 text-indigo-500"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Submissions</span>
            </button>
          </div>

          <div className="p-4 divide-y divide-slate-200 dark:divide-slate-800">
            {sideTab === "leaderboard" ? (
              leaderboard.map((entry) => (
                <div key={entry.user_id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-xs font-mono text-slate-500">#{entry.rank}</span>
                    <div className="w-7 h-7 rounded-full bg-indigo-500/15 text-indigo-400 flex items-center justify-center text-xs font-semibold shrink-0">
                      {entry.avatar_initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{entry.full_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {entry.problems_solved} solved · <Flame className="w-3 h-3 inline text-amber-500" /> {entry.streak_days}d
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-indigo-500 shrink-0">
                    {entry.xp} XP
                  </span>
                </div>
              ))
            ) : submissions.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No submissions yet.</p>
            ) : (
              submissions.slice(0, 8).map((sub) => (
                <div key={sub.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{sub.problem_title}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {sub.language} · {sub.execution_time_ms} ms
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded shrink-0 ${
                      sub.verdict === "Accepted"
                        ? "bg-emerald-500/10 text-emerald-500"
                        : "bg-rose-500/10 text-rose-500"
                    }`}
                  >
                    {sub.verdict}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
