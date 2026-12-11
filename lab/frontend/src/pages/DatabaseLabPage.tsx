import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Code,
  Database,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Table as TableIcon,
  Trophy,
  XCircle,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { devlabsService } from "../services/devlabsService";
import type {
  DatabaseOverview,
  MongoChallenge,
  MongoChallengeSubmitResult,
  MongoCollectionInfo,
  MongoQueryResult,
} from "../types/devlabs";

const QUICK_QUERIES = [
  { label: "Find active pro users", q: 'db.users.find({ plan: "pro", active: true }).limit(10)' },
  { label: "Top 5 cheapest products", q: "db.products.find({ stock: { $gt: 0 } }).sort({ price: 1 }).limit(5)" },
  {
    label: "Revenue by order status",
    q: 'db.orders.aggregate([\n  { $group: { _id: "$status", revenue: { $sum: "$total" }, orders: { $sum: 1 } } },\n  { $sort: { revenue: -1 } }\n])',
  },
  {
    label: "Join orders + users ($lookup)",
    q: 'db.orders.aggregate([\n  { $limit: 5 },\n  { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "buyer" } },\n  { $unwind: "$buyer" },\n  { $project: { total: 1, status: 1, buyerName: "$buyer.name" } }\n])',
  },
  { label: "Explain query plan", q: 'db.users.find({ email: "aarav.sharma1@campus.dev" }).explain()' },
];

export const DatabaseLabPage: React.FC = () => {
  const { theme } = useTheme();
  const [overview, setOverview] = useState<DatabaseOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedColl, setSelectedColl] = useState<MongoCollectionInfo | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<MongoChallenge | null>(null);
  const [showHint, setShowHint] = useState(false);

  const [query, setQuery] = useState(QUICK_QUERIES[0].q);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<MongoQueryResult | null>(null);
  const [gradeResult, setGradeResult] = useState<MongoChallengeSubmitResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "json">("table");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await devlabsService.getDatabaseOverview();
      setOverview(data);
      if (data.collections.length > 0 && !selectedColl) {
        setSelectedColl(data.collections[0]);
      }
    } catch (e: unknown) {
      setQueryError(e instanceof Error ? e.message : "Failed to load Database Lab");
    } finally {
      setLoading(false);
    }
  }, [selectedColl]);

  useEffect(() => {
    loadOverview();
  }, []);

  const handleRunQuery = async () => {
    setRunning(true);
    setQueryError(null);
    setGradeResult(null);
    try {
      const res = await devlabsService.runMongoQuery(query);
      setResult(res);
      if (!Array.isArray(res.result)) setViewMode("json");
      if (res.kind === "write") {
        const refreshed = await devlabsService.getDatabaseOverview();
        setOverview(refreshed);
      }
    } catch (e: unknown) {
      setQueryError(e instanceof Error ? e.message : "Query failed");
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitChallenge = async () => {
    if (!activeChallenge) return;
    setSubmitting(true);
    setQueryError(null);
    try {
      const res = await devlabsService.submitMongoChallenge(activeChallenge.id, query);
      setGradeResult(res);
      const refreshed = await devlabsService.getDatabaseOverview();
      setOverview(refreshed);
    } catch (e: unknown) {
      setQueryError(e instanceof Error ? e.message : "Challenge submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetDb = async () => {
    const res = await devlabsService.resetMongoDataset();
    setOverview((prev) => (prev ? { ...prev, collections: res.collections } : prev));
    setResult(null);
    setQueryError(null);
  };

  const rows = Array.isArray(result?.result) ? (result?.result as Record<string, unknown>[]) : [];

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0b0e14]">
      {/* Top Bar */}
      <div className="h-12 px-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <Link
            to="/labs"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-sky-500" />
            <h1 className="text-sm font-semibold text-slate-900 dark:text-white">
              Database Lab · MongoDB Practice Engine
            </h1>
          </div>
          {overview && (
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                overview.db_online
                  ? "bg-emerald-500/10 text-emerald-500"
                  : "bg-rose-500/10 text-rose-500"
              }`}
            >
              {overview.db_online ? "MongoDB Connected" : "MongoDB Offline"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleResetDb}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Dataset
          </button>
          <button
            onClick={handleRunQuery}
            disabled={running || submitting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium disabled:opacity-50"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            Run Query
          </button>
          {activeChallenge && (
            <button
              onClick={handleSubmitChallenge}
              disabled={running || submitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trophy className="w-3.5 h-3.5" />}
              Submit Challenge
            </button>
          )}
        </div>
      </div>

      {overview && !overview.db_online && (
        <div className="px-4 py-2.5 bg-rose-500/10 border-b border-rose-500/30 text-xs font-mono text-rose-400">
          {overview.db_error || "Practice MongoDB is not reachable."}
        </div>
      )}

      {/* Main 3-column Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT: Collections & Schema Inspector */}
        <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex flex-col min-h-0">
          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Practice Collections
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {loading ? (
              <div className="text-xs font-mono text-slate-500 p-2">Loading collections...</div>
            ) : (
              overview?.collections.map((c) => {
                const isSel = selectedColl?.name === c.name;
                return (
                  <div
                    key={c.name}
                    className={`rounded-md border transition-colors ${
                      isSel
                        ? "border-sky-500/50 bg-sky-500/5"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0b0e14]"
                    }`}
                  >
                    <button
                      onClick={() => {
                        setSelectedColl(c);
                        setQuery(`db.${c.name}.find({}).limit(10)`);
                      }}
                      className="w-full px-3 py-2 flex items-center justify-between text-xs font-mono"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">{c.name}</span>
                      <span className="text-slate-500">{c.count} docs</span>
                    </button>
                    {isSel && (
                      <div className="px-3 pb-2.5 pt-1 border-t border-slate-200/70 dark:border-slate-800/80 space-y-2 text-[11px]">
                        <div>
                          <div className="text-slate-400 mb-1">Fields:</div>
                          <div className="flex flex-wrap gap-1">
                            {c.fields.map((f) => (
                              <span
                                key={f}
                                className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-slate-700 dark:text-slate-300"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 mb-1">Indexes:</div>
                          {c.indexes.map((ix) => (
                            <div key={ix.name} className="font-mono text-[10px] text-slate-500 truncate">
                              {ix.name}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* CENTER: Query Editor + Live Results */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Active Challenge Banner (when a challenge is selected) */}
          {activeChallenge && (
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-indigo-500/5 flex items-start justify-between gap-4 shrink-0">
              <div className="text-xs space-y-1">
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-indigo-500 font-semibold">{activeChallenge.topic}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{activeChallenge.difficulty}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-amber-500">+{activeChallenge.xp} XP</span>
                </div>
                <p className="text-sm text-slate-900 dark:text-white font-medium">
                  {activeChallenge.prompt}
                </p>
                {showHint && (
                  <p className="text-xs text-amber-500 font-mono">Hint: {activeChallenge.hint}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Hint
                </button>
                <button
                  onClick={() => {
                    setActiveChallenge(null);
                    setGradeResult(null);
                  }}
                  className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-white px-2 py-1"
                >
                  Playground Mode
                </button>
              </div>
            </div>
          )}

          {/* Quick Templates Bar */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0d111a] flex items-center gap-1.5 overflow-x-auto shrink-0">
            <span className="text-[11px] font-mono text-slate-500 mr-1 shrink-0">Templates:</span>
            {QUICK_QUERIES.map((t) => (
              <button
                key={t.label}
                onClick={() => setQuery(t.q)}
                className="px-2 py-1 rounded bg-white dark:bg-[#151b28] border border-slate-200 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300 hover:border-sky-500/60 shrink-0"
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Query Editor */}
          <div className="h-48 shrink-0 border-b border-slate-200 dark:border-slate-800">
            <Editor
              height="100%"
              language="javascript"
              value={query}
              onChange={(v) => setQuery(v ?? "")}
              theme={theme === "dark" ? "vs-dark" : "light"}
              options={{
                fontSize: 13,
                fontFamily: "JetBrains Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: "on",
                padding: { top: 10 },
              }}
            />
          </div>

          {/* Results Area */}
          <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-[#0f131c]">
            <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center gap-2 font-mono text-slate-500">
                <span>Output</span>
                {result && (
                  <>
                    <span>·</span>
                    <span className="text-emerald-500">{result.method}()</span>
                    {result.count !== null && <span>({result.count} docs)</span>}
                    <span>· {result.execution_ms} ms</span>
                    {result.kind === "write" && result.count_before !== undefined && (
                      <span className="text-amber-500">
                        · {result.collection}: {result.count_before} → {result.count_after} docs
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setViewMode("table")}
                  className={`px-2 py-1 rounded text-[11px] inline-flex items-center gap-1 ${
                    viewMode === "table"
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  <TableIcon className="w-3 h-3" /> Table
                </button>
                <button
                  onClick={() => setViewMode("json")}
                  className={`px-2 py-1 rounded text-[11px] inline-flex items-center gap-1 ${
                    viewMode === "json"
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  <Code className="w-3 h-3" /> JSON
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-3 text-xs">
              {queryError && (
                <div className="mb-3 p-3 rounded border border-rose-500/30 bg-rose-500/10 text-rose-400 font-mono">
                  {queryError}
                </div>
              )}

              {gradeResult && (
                <div
                  className={`mb-3 p-3 rounded border flex items-start justify-between gap-3 ${
                    gradeResult.passed
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                      : "border-rose-500/40 bg-rose-500/10 text-rose-400"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {gradeResult.passed ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold">
                        {gradeResult.passed ? "Challenge Passed!" : "Not Quite Right"}
                      </div>
                      <div className="text-xs opacity-90 mt-0.5">{gradeResult.detail}</div>
                    </div>
                  </div>
                  {gradeResult.xp_awarded > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-500 shrink-0">
                      <Sparkles className="w-3.5 h-3.5" /> +{gradeResult.xp_awarded} XP
                    </span>
                  )}
                </div>
              )}

              {!result ? (
                <div className="py-10 text-center font-mono text-slate-500">
                  Write a MongoDB query above (e.g. <code className="text-sky-500">db.users.find(&#123;&#125;).limit(10)</code>) and click Run Query.
                </div>
              ) : viewMode === "table" && rows.length > 0 && result.columns.length > 0 ? (
                <div className="overflow-x-auto rounded border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left border-collapse font-mono text-[11px]">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-[#0b0e14] border-b border-slate-200 dark:border-slate-800">
                        {result.columns.map((col) => (
                          <th key={col} className="py-2 px-3 text-slate-500 font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                          {result.columns.map((col) => {
                            const v = row[col];
                            const formatted =
                              v === undefined
                                ? ""
                                : typeof v === "object" && v !== null
                                ? JSON.stringify(v)
                                : String(v);
                            return (
                              <td
                                key={col}
                                className="py-1.5 px-3 text-slate-800 dark:text-slate-200 max-w-xs truncate"
                                title={formatted}
                              >
                                {formatted}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <pre className="p-3 rounded bg-slate-50 dark:bg-[#0b0e14] border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-800 dark:text-slate-200 overflow-x-auto">
                  {JSON.stringify(result.result, null, 2)}
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Graded Database Challenges */}
        <aside className="w-72 lg:w-80 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex flex-col min-h-0">
          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500">
            <span>Practice Challenges</span>
            <span>
              {overview?.challenges.filter((c) => c.status === "completed").length || 0}/
              {overview?.challenges.length || 0}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {overview?.challenges.map((ch) => {
              const isSel = activeChallenge?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  onClick={() => {
                    setActiveChallenge(ch);
                    setShowHint(false);
                    setGradeResult(null);
                    setQuery(`db.${ch.collection}.find({})`);
                  }}
                  className={`w-full text-left p-3.5 transition-colors flex items-start gap-2.5 ${
                    isSel
                      ? "bg-indigo-500/10"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
                >
                  {ch.status === "completed" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-0.5">
                      <span className="text-sky-500">{ch.topic}</span>
                      <span className="text-amber-500">+{ch.xp} XP</span>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200 line-clamp-2">
                      {ch.prompt}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
