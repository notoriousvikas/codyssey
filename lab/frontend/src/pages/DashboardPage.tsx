import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Play,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { dashboardService } from "../services/dashboardService";
import { labsService } from "../services/labsService";
import type { AchievementItem, DashboardResponse } from "../types/api";
import { DifficultyBadge } from "../components/common/DifficultyBadge";

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([dashboardService.getDashboard(), labsService.getAchievements()])
      .then(([dash, achs]) => {
        setData(dash);
        setAchievements(achs);
      })
      .catch((err) => setError(err.message || "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
        <div className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800/60" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="p-6 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <h2 className="font-semibold mb-1">Unable to connect to Codyssey API</h2>
          <p className="text-sm opacity-90">{error}</p>
        </div>
      </div>
    );
  }

  const { stats } = data;
  const xpIntoLevel = stats.xp % 250;
  const levelPct = Math.min(100, Math.round((xpIntoLevel / 250) * 100));

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Welcome & Continue Learning */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-indigo-500 mb-1">
                Student Engineering Hub
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Welcome back, {data.student_name}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                @{data.username} · Level {stats.level} · {stats.xp} XP
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70">
              <Flame className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold">{stats.current_streak_days} day streak</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Overall Curriculum Mastery</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-200">
                {stats.overall_progress_percent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{ width: `${stats.overall_progress_percent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              <span>Level {stats.level} progress ({xpIntoLevel}/250 XP to Level {stats.level + 1})</span>
              <span>{levelPct}%</span>
            </div>
          </div>
        </div>

        {/* Continue Learning Card */}
        <div className="p-6 rounded-xl border border-indigo-500/30 bg-indigo-500/5 dark:bg-indigo-950/20 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-2">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Continue Learning</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {data.continue_learning.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {data.continue_learning.category} · {data.continue_learning.subtitle}
            </p>
          </div>
          <Link
            to={data.continue_learning.route}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
          >
            <span>Resume Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Core Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Problems Solved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono">
            {stats.problems_solved}
            <span className="text-sm font-normal text-slate-500"> / {stats.total_problems}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Projects Completed</span>
            <Layers className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono">
            {stats.projects_completed}
            <span className="text-sm font-normal text-slate-500"> / {stats.total_projects}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Lab Completion</span>
            <Target className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono">{stats.lab_completion_percent}%</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Current Streak</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono">{stats.current_streak_days} days</div>
        </div>
      </section>

      {/* Lab Categories Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Labs Ecosystem
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            8 specialized environments
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.lab_categories.map((cat) => {
            const pct = cat.total_modules
              ? Math.round((cat.completed_modules / cat.total_modules) * 100)
              : 0;
            return (
              <Link
                key={cat.id}
                to={cat.route}
                className="group p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] hover:border-indigo-500/40 transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cat.accent_color }}
                    />
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                        cat.status === "active"
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-slate-500/10 text-slate-400"
                      }`}
                    >
                      {cat.status === "active" ? "LIVE" : "PHASE 3–5"}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-indigo-500 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {cat.description}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono text-slate-500">
                    <span>
                      {cat.completed_modules}/{cat.total_modules} modules
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: cat.accent_color }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recommended Challenges & Recently Attempted */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recommended */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <h2 className="text-sm font-semibold">Recommended Challenges</h2>
            </div>
            <Link to="/arena" className="text-xs text-indigo-500 hover:underline">
              View Arena →
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.recommended_challenges.map((ch) => (
              <Link
                key={ch.id}
                to={`/arena/${ch.slug}`}
                className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{ch.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {ch.reason} · {ch.topics.join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-indigo-500">+{ch.xp_reward} XP</span>
                  <DifficultyBadge difficulty={ch.difficulty} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recently Attempted */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <h2 className="text-sm font-semibold">Recently Attempted</h2>
            </div>
            <Link to="/arena" className="text-xs text-indigo-500 hover:underline">
              All Submissions
            </Link>
          </div>
          {data.recently_attempted.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No attempts yet. Open the Coding Arena to start solving!
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.recently_attempted.map((item, idx) => (
                <Link
                  key={`${item.problem_id}-${idx}`}
                  to={`/arena/${item.slug}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 font-mono">{item.language}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                        item.verdict === "Accepted"
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-rose-500/10 text-rose-500"
                      }`}
                    >
                      {item.verdict}
                    </span>
                    <DifficultyBadge difficulty={item.difficulty} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Learning Paths */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Learning Paths</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.learning_paths.map((lp) => (
            <div
              key={lp.id}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] flex flex-col justify-between gap-4"
            >
              <div>
                <span className="text-[11px] font-mono text-indigo-500">{lp.category}</span>
                <h3 className="text-sm font-semibold mt-1">{lp.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{lp.subtitle}</p>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>
                    {lp.completed_steps}/{lp.total_steps} steps · ~{lp.estimated_hours}h
                  </span>
                  <span className="font-mono">{lp.progress_percent}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${lp.progress_percent}%` }}
                  />
                </div>
                <Link
                  to={lp.next_item_route}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-500 hover:text-indigo-400 pt-1"
                >
                  <span>Next: {lp.next_item_title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Achievements & Weekly Challenge */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold">Achievements &amp; Badges</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-4 rounded-xl border ${
                  ach.unlocked
                    ? "border-amber-500/30 bg-amber-500/5"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] opacity-60"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Trophy className={`w-4 h-4 ${ach.unlocked ? "text-amber-500" : "text-slate-500"}`} />
                  <span className="text-[11px] font-mono text-indigo-500">+{ach.xp_bonus} XP</span>
                </div>
                <h3 className="text-sm font-semibold">{ach.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{ach.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-semibold">Weekly Challenge &amp; Certificates</h2>
          <div className="p-5 rounded-xl border border-indigo-500/30 bg-indigo-500/5 space-y-4">
            <div>
              <span className="text-[11px] font-mono uppercase text-indigo-400">Weekly Sprint · +250 XP</span>
              <h3 className="text-sm font-semibold mt-1">Complete 3 Labs + 1 Studio Project</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Projects Completed: {stats.projects_completed} / {stats.total_projects}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="font-semibold mb-1">Project Certificates</div>
              <p className="text-slate-500 dark:text-slate-400">
                {stats.projects_completed > 0
                  ? `${stats.projects_completed} verified certificate(s) earned in Project Studio.`
                  : "Complete a Project Studio build with 70%+ score to unlock your certificate."}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
