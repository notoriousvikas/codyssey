import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Bug,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  FolderGit2,
  Layers,
  Server,
  Swords,
  Terminal,
  Trophy,
  XCircle,
} from "lucide-react";
import { devlabsService } from "../services/devlabsService";
import type { DevLabDashboard } from "../types/devlabs";

const CATEGORY_ICONS: Record<string, React.FC<{ className?: string }>> = {
  backend: Server,
  frontend: Code2,
  database: Database,
  dsa: Swords,
  fullstack: FolderGit2,
};

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export const LabsHubPage: React.FC = () => {
  const [data, setData] = useState<DevLabDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    devlabsService
      .getDashboard()
      .then(setData)
      .catch((e) => setError(e.message || "Failed to load Labs dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-44 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-4 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm">
          {error || "Unable to load developer labs."}
        </div>
      </div>
    );
  }

  const xpPct = Math.min(100, Math.round((data.xp / Math.max(1, data.next_level_xp)) * 100));

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header + Live Progress Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
            <Terminal className="w-3.5 h-3.5 text-emerald-500" />
            <span>Virtual Developer Campus · Engineering Labs</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Developer Labs Workspace
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Write real backend services, execute MongoDB queries against live practice collections, solve DSA problems, and build multi-file projects verified by automated test suites.
          </p>
        </div>

        <div className="w-full lg:w-80 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              Level {data.level}
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {data.xp} / {data.next_level_xp} XP
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-center">
            <div>
              <div className="text-sm font-mono font-semibold text-slate-900 dark:text-white">
                {data.stats.exercises_done + data.stats.db_done}
              </div>
              <div className="text-[11px] text-slate-500">Completed</div>
            </div>
            <div>
              <div className="text-sm font-mono font-semibold text-slate-900 dark:text-white">
                {data.totals.tests_passed}
              </div>
              <div className="text-[11px] text-slate-500">Tests Passed</div>
            </div>
            <div>
              <div className="text-sm font-mono font-semibold text-slate-900 dark:text-white">
                {formatTime(data.totals.time_spent_s)}
              </div>
              <div className="text-[11px] text-slate-500">Lab Time</div>
            </div>
          </div>
        </div>
      </div>

      {/* Adaptive Debugging Lab Banner */}
      <section>
        <Link
          to="/labs/debugging"
          className="group flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl border border-rose-500/30 bg-gradient-to-r from-rose-500/10 via-indigo-500/5 to-transparent hover:border-rose-500/50 transition-colors"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0">
              <Bug className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  AI-Powered Adaptive Debugging Lab
                </h2>
                <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-500 text-[10px] font-mono uppercase">
                  Groq Mentor
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
                Find and fix real bugs in Node.js + Express, Python + FastAPI, and MongoDB. Get 4-level
                progressive hints without spoilers and track your weak concepts in My Debugging Intelligence.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shrink-0 group-hover:opacity-90">
            Open Debugging Lab
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>
      </section>

      {/* 5 Main Lab Categories */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Lab Tracks
          </h2>
          <span className="text-xs font-mono text-slate-500">
            5 dedicated engineering environments
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || Layers;
            const pct = cat.total > 0 ? Math.round((cat.done / cat.total) * 100) : 0;
            const targetRoute = cat.id === "dsa" ? "/arena" : cat.route;

            return (
              <Link
                key={cat.id}
                to={targetRoute}
                className="group relative flex flex-col justify-between p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-0.5 rounded-t-lg"
                  style={{ backgroundColor: cat.accent }}
                />
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-8 h-8 rounded-md flex items-center justify-center bg-slate-100 dark:bg-slate-800/80"
                        style={{ color: cat.accent }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                        {cat.name}
                      </h3>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-slate-900 dark:group-hover:text-white transition-all" />
                  </div>
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {cat.tagline}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {cat.blurb}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-slate-600 dark:text-slate-400">
                      {cat.done} / {cat.total} completed
                    </span>
                    <span style={{ color: cat.accent }}>{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: cat.accent }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-column: Recent Runs & Skills/Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              Recent Test Runs
            </h2>
            <span className="text-xs font-mono text-slate-500">
              {data.totals.attempts} total attempts
            </span>
          </div>

          {data.recent_attempts.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 font-mono">
              No test runs yet. Open any lab workspace and run the test suite to record progress.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {data.recent_attempts.map((att, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {att.all_passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span className="font-mono text-slate-800 dark:text-slate-200 truncate">
                      {att.key}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 font-mono">
                    <span className={att.all_passed ? "text-emerald-500" : "text-amber-500"}>
                      {att.passed}/{att.total} passed
                    </span>
                    <span className="text-slate-400">
                      {new Date(att.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Trophy className="w-4 h-4 text-amber-500" />
              Lab Achievements
            </h2>
            <div className="space-y-2">
              {data.all_achievements.map((a) => (
                <div
                  key={a.code}
                  className={`p-2.5 rounded-md border text-xs flex items-start gap-2.5 ${
                    a.unlocked
                      ? "border-emerald-500/30 bg-emerald-500/5 text-slate-900 dark:text-slate-100"
                      : "border-slate-200 dark:border-slate-800/80 opacity-55"
                  }`}
                >
                  <Award className={`w-4 h-4 shrink-0 mt-0.5 ${a.unlocked ? "text-emerald-500" : "text-slate-400"}`} />
                  <div>
                    <div className="font-medium">{a.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{a.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {data.skills.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Verified Skills
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
