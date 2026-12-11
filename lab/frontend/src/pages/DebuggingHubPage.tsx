import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  Bug,
  CheckCircle2,
  Database,
  Flame,
  Lightbulb,
  Loader2,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { debuggingService } from "../services/debuggingService";
import type {
  DebugChallengeSummary,
  DebugDifficulty,
  DebugTechnology,
  DebugTechnologyInfo,
  DebuggingIntelligence,
} from "../types/debugging";

const TECH_TABS: Array<{ id: "all" | DebugTechnology; label: string }> = [
  { id: "all", label: "All Technologies" },
  { id: "node-express", label: "Node.js + Express" },
  { id: "python-fastapi", label: "Python + FastAPI" },
  { id: "mongodb", label: "Database Lab (MongoDB)" },
];

const DIFF_FILTERS: Array<{ id: "all" | DebugDifficulty; label: string }> = [
  { id: "all", label: "All Levels" },
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

function diffStyle(d: string): string {
  if (d === "beginner") return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
  if (d === "intermediate") return "bg-amber-500/10 text-amber-500 border-amber-500/20";
  return "bg-rose-500/10 text-rose-500 border-rose-500/20";
}

function techLabel(t: DebugTechnology): string {
  if (t === "node-express") return "Node.js + Express";
  if (t === "python-fastapi") return "Python + FastAPI";
  return "MongoDB";
}

export const DebuggingHubPage: React.FC = () => {
  const navigate = useNavigate();
  const [tech, setTech] = useState<"all" | DebugTechnology>("all");
  const [difficulty, setDifficulty] = useState<"all" | DebugDifficulty>("all");
  const [selectedTopic, setSelectedTopic] = useState<string>("auto");
  const [techInfos, setTechInfos] = useState<DebugTechnologyInfo[]>([]);

  const [challenges, setChallenges] = useState<DebugChallengeSummary[]>([]);
  const [intel, setIntel] = useState<DebuggingIntelligence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState<string | null>(null);

  useEffect(() => {
    debuggingService
      .getTechnologies()
      .then((list) => setTechInfos(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSelectedTopic("auto");
  }, [tech]);

  const activeTechForGen: DebugTechnology = tech === "all" ? "node-express" : tech;
  const availableTopics =
    techInfos.find((t) => t.id === activeTechForGen)?.topics || [];

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, intelRes] = await Promise.all([
        debuggingService.listChallenges({ technology: tech, difficulty }),
        debuggingService.getIntelligence(tech),
      ]);
      setChallenges(listRes.items);
      setIntel(intelRes);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load debugging labs");
    } finally {
      setLoading(false);
    }
  }, [tech, difficulty]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerateAdaptive = async () => {
    const targetTech: DebugTechnology = activeTechForGen;
    setGenerating(true);
    setGenMessage(null);
    try {
      const res = await debuggingService.generateAdaptiveChallenge({
        technology: targetTech,
        topic: selectedTopic === "auto" ? undefined : selectedTopic,
        difficulty: difficulty === "all" ? undefined : difficulty,
        force_new: true,
      });
      setGenMessage(res.reason);
      await loadData();
      navigate(`/labs/debugging/${res.challenge.id}`);
    } catch (e: unknown) {
      setGenMessage(e instanceof Error ? e.message : "Could not generate adaptive challenge");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-500 mb-1.5">
            <Bug className="w-3.5 h-3.5" />
            <span>AI-Powered Adaptive Debugging Lab</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Find the Bug &amp; Fix It
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Debug realistic backend APIs and MongoDB queries. Our Groq-powered mentor guides you with
            progressive hints—never handing out the answer—and adapts future challenges to your real
            mistake patterns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {availableTopics.length > 0 && (
            <select
              aria-label="Select Topic"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111622] text-xs font-mono text-slate-700 dark:text-slate-200"
            >
              <option value="auto">Topic: Adaptive (Weakest Area)</option>
              {availableTopics.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  Topic: {tp.label}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleGenerateAdaptive}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-medium shadow-sm transition-colors shrink-0"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating &amp; Verifying Challenge...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  Generate Adaptive Challenge ({tech === "all" ? "Node.js" : techLabel(tech)})
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {genMessage && (
        <div className="p-3 rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-xs font-mono">
          {genMessage}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* MY DEBUGGING INTELLIGENCE DASHBOARD */}
      {intel && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  My Debugging Intelligence
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live diagnostics computed strictly from your verified submission history
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-md border text-[11px] font-mono uppercase ${diffStyle(
                  intel.recommended_difficulty
                )}`}
              >
                Adaptive Level: {intel.recommended_difficulty}
              </span>
              <span className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Groq Mentor: {intel.groq_enabled ? "Online" : "Fallback"}
              </span>
            </div>
          </div>

          {/* Grounded AI Insight Banner */}
          <div className="p-4 rounded-lg border border-indigo-500/25 bg-indigo-500/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Target className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {intel.insight}
              </p>
            </div>
            {intel.recommended_next_challenge && (
              <Link
                to={`/labs/debugging/${intel.recommended_next_challenge.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shrink-0 hover:opacity-90 transition-opacity"
              >
                <span>Start Recommended</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {/* Key Metric Tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0d111a]">
              <div className="text-[11px] font-mono uppercase text-slate-500">Challenges Solved</div>
              <div className="text-xl font-mono font-semibold text-emerald-500 mt-1">
                {intel.challenges_solved}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {intel.challenges_attempted} attempted
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0d111a]">
              <div className="text-[11px] font-mono uppercase text-slate-500">Average Attempts</div>
              <div className="text-xl font-mono font-semibold text-slate-900 dark:text-white mt-1">
                {intel.average_attempts || "—"}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {intel.total_submissions} total submissions
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0d111a]">
              <div className="text-[11px] font-mono uppercase text-slate-500">Weak Concepts</div>
              <div className="text-xl font-mono font-semibold text-amber-500 mt-1">
                {intel.weakest_concepts.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {intel.concepts_requiring_revision.length} needing revision
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0d111a]">
              <div className="text-[11px] font-mono uppercase text-slate-500">Concepts Improved</div>
              <div className="text-xl font-mono font-semibold text-indigo-500 mt-1">
                {(intel.improved_concepts || []).length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {intel.strongest_concepts.length} strong overall
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0d111a]">
              <div className="text-[11px] font-mono uppercase text-slate-500 flex items-center gap-1">
                <Lightbulb className="w-3 h-3 text-indigo-400" />
                Hint Usage
              </div>
              <div className="text-xl font-mono font-semibold text-slate-900 dark:text-white mt-1">
                {intel.hint_usage?.total_hints_used ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {intel.hint_usage?.avg_hints_per_challenge
                  ? `${intel.hint_usage.avg_hints_per_challenge} avg / challenge`
                  : "no hints used yet"}
              </div>
            </div>
          </div>

          {/* 3-column intelligence breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Most Repeated Mistakes */}
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0d111a] space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                Most Repeated Mistakes
              </h3>
              {intel.most_repeated_mistakes.length === 0 ? (
                <p className="text-xs text-slate-500 font-mono py-3">
                  No repeated mistake patterns recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {intel.most_repeated_mistakes.slice(0, 4).map((m) => (
                    <div
                      key={m.category}
                      className="p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {m.label}
                        </span>
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500">
                          {m.count}x
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {m.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weakest vs Strongest Concepts */}
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0d111a] space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Weakest &amp; Strongest Concepts
              </h3>
              {intel.weakest_concepts.length === 0 && intel.strongest_concepts.length === 0 ? (
                <p className="text-xs text-slate-500 font-mono py-3">
                  Submit debugging attempts to build your concept mastery map.
                </p>
              ) : (
                <div className="space-y-3">
                  {intel.weakest_concepts.slice(0, 3).map((c) => (
                    <div key={`w-${c.concept}`} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-300">{c.label}</span>
                        <span className="font-mono text-[11px] text-amber-500">
                          {c.mastery_pct}% ({c.failures} fails)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: `${Math.max(8, c.mastery_pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {intel.strongest_concepts.slice(0, 3).map((c) => (
                    <div key={`s-${c.concept}`} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-300">{c.label}</span>
                        <span className="font-mono text-[11px] text-emerald-500">
                          {c.mastery_pct}% ({c.successes} solved)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${Math.max(12, c.mastery_pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Improvement Trend */}
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0d111a] space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
                Improvement Trend
              </h3>
              {intel.improvement_trend.length === 0 ? (
                <p className="text-xs text-slate-500 font-mono py-3">
                  Your real pass-rate progression will appear here after your first submission.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-end gap-1.5 h-24 pt-2">
                    {intel.improvement_trend.slice(-10).map((pt) => (
                      <div
                        key={pt.index}
                        className="flex-1 flex flex-col items-center justify-end h-full gap-1"
                        title={`#${pt.index} ${pt.challenge_title}: ${Math.round(
                          pt.pass_ratio * 100
                        )}% tests passed (Cumulative solve rate: ${pt.cumulative_solve_rate}%)`}
                      >
                        <div
                          className={`w-full rounded-t ${
                            pt.solved ? "bg-emerald-500" : "bg-amber-500/70"
                          }`}
                          style={{ height: `${Math.max(14, Math.round(pt.pass_ratio * 100))}%` }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>Oldest</span>
                    <span>
                      Latest solve rate:{" "}
                      {intel.improvement_trend[intel.improvement_trend.length - 1]
                        ?.cumulative_solve_rate ?? 0}
                      %
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Technology & Difficulty Filters */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TECH_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTech(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  tech === t.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white dark:bg-[#111622] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DIFF_FILTERS.map((d) => (
              <button
                key={d.id}
                onClick={() => setDifficulty(d.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                  difficulty === d.id
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent"
                    : "bg-white dark:bg-[#111622] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Challenge Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-48 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] animate-pulse"
              />
            ))}
          </div>
        ) : challenges.length === 0 ? (
          <div className="p-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-center text-sm text-slate-500">
            No debugging challenges match this filter. Click{" "}
            <span className="font-semibold text-indigo-500">Generate Adaptive Challenge</span> to
            create one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {challenges.map((ch) => (
              <Link
                key={ch.id}
                to={`/labs/debugging/${ch.id}`}
                className="group flex flex-col justify-between p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] hover:border-indigo-500/50 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {ch.technology === "mongodb" ? (
                        <Database className="w-3.5 h-3.5 text-amber-500" />
                      ) : (
                        <Server className="w-3.5 h-3.5 text-emerald-500" />
                      )}
                      {techLabel(ch.technology)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-mono uppercase ${diffStyle(
                        ch.difficulty
                      )}`}
                    >
                      {ch.difficulty}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-slate-900 dark:text-white text-sm group-hover:text-indigo-500 transition-colors">
                        {ch.title}
                      </h3>
                      {ch.status === "solved" && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                      {ch.problem_description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                      {ch.learning_concept.replace(/_/g, " ")}
                    </span>
                    {ch.targets_weak_area && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 text-[10px] font-mono">
                        <Flame className="w-3 h-3" />
                        Weak Area Focus
                      </span>
                    )}
                    {ch.source === "ai_generated" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-mono">
                        <Sparkles className="w-3 h-3" />
                        Adaptive AI
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span className="flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    {ch.attempts || 0} attempts · +{ch.xp} XP
                  </span>
                  <span className="inline-flex items-center gap-1 text-indigo-500 group-hover:translate-x-0.5 transition-transform">
                    Debug <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
