import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Bug,
  CheckCircle2,
  FileCode2,
  HelpCircle,
  Lightbulb,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Terminal,
  Unlock,
  XCircle,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { debuggingService } from "../services/debuggingService";
import type {
  ChallengeSubmissionHistoryItem,
  DebugExplainErrorResponse,
  DebugHintEntry,
  DebugRunResponse,
  DebugSubmitResponse,
  DebugWorkspaceDetail,
} from "../types/debugging";

function monacoLangFor(path: string, fallback: string): string {
  if (path.endsWith(".py")) return "python";
  if (path.endsWith(".js") || path.endsWith(".mjs") || path.endsWith(".cjs")) return "javascript";
  if (path.endsWith(".json")) return "json";
  return fallback || "javascript";
}

const HINT_LEVEL_LABELS = [
  { level: 1, title: "Direction" },
  { level: 2, title: "Narrow Down" },
  { level: 3, title: "Guidance" },
  { level: 4, title: "Code Clue" },
];

export const DebuggingWorkspacePage: React.FC = () => {
  const { challengeId = "" } = useParams<{ challengeId: string }>();
  const { theme } = useTheme();

  const [ws, setWs] = useState<DebugWorkspaceDetail | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [activeFile, setActiveFile] = useState<string>("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Execution / Bottom Panel state
  const [bottomTab, setBottomTab] = useState<"tests" | "terminal" | "errors" | "history">("tests");
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResp, setRunResp] = useState<DebugRunResponse | null>(null);
  const [submitResp, setSubmitResp] = useState<DebugSubmitResponse | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [history, setHistory] = useState<ChallengeSubmissionHistoryItem[]>([]);

  // Right Panel — AI Debugging Mentor state
  const [hints, setHints] = useState<DebugHintEntry[]>([]);
  const [hintLevel, setHintLevel] = useState(0);
  const [hintLoading, setHintLoading] = useState(false);

  const [errorExp, setErrorExp] = useState<DebugExplainErrorResponse | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);

  const [reviewFiles, setReviewFiles] = useState<Record<string, string> | null>(null);
  const [bugExplanations, setBugExplanations] = useState<string[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [mentorNotice, setMentorNotice] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await debuggingService.getWorkspace(challengeId);
      setWs(data);
      setFiles(data.files);
      const keys = Object.keys(data.files).sort();
      setActiveFile(keys[0] || "");
      setHints(data.hints_given || []);
      setHintLevel(data.hint_level || 0);
      setReviewFiles(data.solution_files || null);
      setBugExplanations(data.bug_explanations || []);
      setHistory(data.submission_history || []);
      setDirty(false);
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : "Failed to load debugging challenge");
    } finally {
      setLoading(false);
    }
  }, [challengeId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleSave = async () => {
    if (!ws) return;
    setSaving(true);
    try {
      await debuggingService.saveWorkspace(ws.id, files);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!ws) return;
    const res = await debuggingService.resetWorkspace(ws.id);
    setFiles(res.files);
    const keys = Object.keys(res.files).sort();
    if (!res.files[activeFile]) setActiveFile(keys[0] || "");
    setDirty(false);
    setSubmitResp(null);
    setRunResp(null);
    setExecError(null);
  };

  const handleRun = async () => {
    if (!ws) return;
    setRunning(true);
    setExecError(null);
    setBottomTab("terminal");
    try {
      const res = await debuggingService.runCode(ws.id, files);
      setRunResp(res);
      setDirty(false);
      if (res.error) setBottomTab("errors");
    } catch (e: unknown) {
      setExecError(e instanceof Error ? e.message : "Execution failed");
      setBottomTab("errors");
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!ws) return;
    setSubmitting(true);
    setExecError(null);
    setBottomTab("tests");
    try {
      const res = await debuggingService.submitSolution(ws.id, files);
      setSubmitResp(res);
      setDirty(false);
      if (res.solution_files) {
        setReviewFiles(res.solution_files);
      }
      if (res.bug_explanations) {
        setBugExplanations(res.bug_explanations);
      }
      setHistory((prev) => [
        {
          id: res.submission_id,
          challenge_id: ws.id,
          challenge_version: res.challenge_version,
          attempt_number: res.attempt_number,
          solved: res.solved,
          execution_status: res.status,
          passed_count: res.passed,
          total_tests: res.total,
          duration_ms: res.duration_ms,
          mistake_category: res.mistake_category,
          fixed_bugs: res.fixed_bugs || [],
          unresolved_bugs: res.unresolved_bugs || [],
          student_improved: Boolean(res.student_improved),
          improvement_summary: res.improvement_summary || "",
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
      setWs((prev) =>
        prev
          ? {
              ...prev,
              status: res.solved ? "solved" : "in_progress",
              attempts: res.attempt_number,
              can_review_solution: res.can_review_solution,
            }
          : prev
      );
    } catch (e: unknown) {
      setExecError(e instanceof Error ? e.message : "Submission evaluation failed");
      setBottomTab("errors");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestHint = async () => {
    if (!ws || hintLevel >= 4) return;
    setHintLoading(true);
    setMentorNotice(null);
    try {
      const latestErr =
        submitResp?.output ||
        submitResp?.failed_tests?.map((t) => `${t.name}: ${t.message}`).join("\n") ||
        runResp?.output ||
        execError ||
        "";
      const res = await debuggingService.requestHint(ws.id, files, hintLevel + 1, latestErr);
      setHints(res.hints_given);
      setHintLevel(res.level);
    } catch (e: unknown) {
      setMentorNotice(e instanceof Error ? e.message : "Unable to fetch hint");
    } finally {
      setHintLoading(false);
    }
  };

  const handleExplainError = async () => {
    if (!ws) return;
    setExplainLoading(true);
    setMentorNotice(null);
    try {
      const errOut = submitResp?.output || runResp?.output || execError || "";
      const failedTests = submitResp?.failed_tests || [];
      const res = await debuggingService.explainError(ws.id, files, errOut, failedTests);
      setErrorExp(res);
    } catch (e: unknown) {
      setMentorNotice(e instanceof Error ? e.message : "Unable to explain error");
    } finally {
      setExplainLoading(false);
    }
  };

  const handleUnlockReview = async () => {
    if (!ws) return;
    setReviewLoading(true);
    setMentorNotice(null);
    try {
      const res = await debuggingService.unlockReview(ws.id);
      setReviewFiles(res.solution_files);
      if (res.bug_explanations) {
        setBugExplanations(res.bug_explanations);
      }
    } catch (e: unknown) {
      setMentorNotice(e instanceof Error ? e.message : "Learning review locked");
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex items-center justify-center text-sm text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Loading Debugging Workspace...
      </div>
    );
  }

  if (loadError || !ws) {
    return (
      <div className="p-8 max-w-3xl mx-auto space-y-4">
        <div className="p-4 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm">
          {loadError || "Challenge not found"}
        </div>
        <Link to="/labs/debugging" className="text-xs font-mono text-indigo-500 hover:underline">
          ← Back to Debugging Lab
        </Link>
      </div>
    );
  }

  const fileList = Object.keys(files).sort();
  const latestTerminal = submitResp?.output || runResp?.output || "";
  const latestErrors =
    execError ||
    runResp?.error ||
    (submitResp && !submitResp.solved
      ? submitResp.failed_tests.map((t) => `✗ ${t.name}\n  ${t.message || ""}`).join("\n\n")
      : "");

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col bg-slate-50 dark:bg-[#0b0e14] overflow-hidden">
      {/* Top Action Toolbar */}
      <div className="h-12 px-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/labs/debugging"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Back to Debugging Lab"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Bug className="w-4 h-4 text-rose-500 shrink-0" />
          <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
            {ws.title}
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300">
            {ws.tech_label}
          </span>
          <span className="hidden md:inline-block px-2 py-0.5 rounded border border-indigo-500/30 bg-indigo-500/10 text-[11px] font-mono uppercase text-indigo-500">
            {ws.difficulty}
          </span>
          {ws.status === "solved" && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[11px] font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Solved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{saving ? "Saving..." : "Save"}</span>
          </button>

          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Reset to original buggy code"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            onClick={handleRun}
            disabled={running || submitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-medium disabled:opacity-50"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>Run</span>
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting || running}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>Submit Fix</span>
          </button>
        </div>
      </div>

      {/* 3-Column Main Grid: LEFT (Problem) | CENTER (Editor + Bottom Console) | RIGHT (AI Mentor) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: Challenge Specification */}
        <aside className="lg:col-span-3 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] overflow-y-auto p-4 space-y-5">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1">
              Topic &amp; Learning Concept
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ws.topic && (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 text-xs font-mono">
                  {ws.topic.replace(/_/g, " ")}
                </div>
              )}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-mono">
                <BookOpen className="w-3.5 h-3.5" />
                {ws.learning_concept.replace(/_/g, " ")}
              </div>
            </div>
          </div>

          {ws.scenario && ws.scenario !== ws.problem_description && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Real-World Scenario
              </h2>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed p-2.5 rounded-md bg-indigo-500/5 border border-indigo-500/20">
                {ws.scenario}
              </p>
            </div>
          )}

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Problem Description
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {ws.problem_description}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Requirements
            </h2>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {ws.requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-indigo-500 mt-0.5">•</span>
                  <span className="leading-relaxed">{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Expected Behaviour
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed p-2.5 rounded-md bg-slate-50 dark:bg-[#111622] border border-slate-200 dark:border-slate-800">
              {ws.expected_behaviour}
            </p>
          </div>

          {ws.evaluation_criteria.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Evaluation Criteria
              </h2>
              <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                {ws.evaluation_criteria.map((c, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* CENTER PANEL: File Explorer + Monaco Editor + BOTTOM Console */}
        <section className="lg:col-span-6 flex flex-col min-h-0 border-r border-slate-200 dark:border-slate-800">
          {/* Editor Area */}
          <div className="flex-1 min-h-0 flex">
            {/* Multi-file Explorer */}
            <div className="w-40 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0d111a] p-2 overflow-y-auto">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-1.5 py-1">
                Explorer
              </div>
              <div className="space-y-0.5 mt-1">
                {fileList.map((fname) => (
                  <button
                    key={fname}
                    onClick={() => setActiveFile(fname)}
                    className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-mono text-left truncate transition-colors ${
                      activeFile === fname
                        ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{fname}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Monaco Editor */}
            <div className="flex-1 min-w-0 flex flex-col">
              <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between text-xs font-mono">
                <span className="text-slate-700 dark:text-slate-200">
                  {activeFile} {dirty && <span className="text-amber-500">●</span>}
                </span>
                <span className="text-[11px] text-slate-500">
                  Attempts: {ws.attempts} · +{ws.xp} XP
                </span>
              </div>
              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  language={monacoLangFor(activeFile, ws.monaco_language)}
                  theme={theme === "dark" ? "vs-dark" : "light"}
                  value={files[activeFile] || ""}
                  onChange={(val) => {
                    setFiles((prev) => ({ ...prev, [activeFile]: val ?? "" }));
                    setDirty(true);
                  }}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    tabSize: 2,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    padding: { top: 10 },
                  }}
                />
              </div>
            </div>
          </div>

          {/* BOTTOM PANEL: Terminal, Compiler Errors, Test Results */}
          <div className="h-56 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d111a] flex flex-col">
            <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setBottomTab("tests")}
                  className={`px-2.5 py-1 rounded text-xs font-mono ${
                    bottomTab === "tests"
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Test Results
                  {submitResp && ` (${submitResp.passed}/${submitResp.total})`}
                </button>
                <button
                  onClick={() => setBottomTab("terminal")}
                  className={`px-2.5 py-1 rounded text-xs font-mono ${
                    bottomTab === "terminal"
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Terminal Output
                </button>
                <button
                  onClick={() => setBottomTab("errors")}
                  className={`px-2.5 py-1 rounded text-xs font-mono ${
                    bottomTab === "errors"
                      ? "bg-slate-200 dark:bg-slate-800 text-rose-500"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Errors
                </button>
                <button
                  onClick={() => setBottomTab("history")}
                  className={`px-2.5 py-1 rounded text-xs font-mono ${
                    bottomTab === "history"
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Submission History{history.length > 0 ? ` (${history.length})` : ""}
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
                {submitResp && (
                  <span
                    className={
                      submitResp.solved ? "text-emerald-500 font-semibold" : "text-rose-500"
                    }
                  >
                    {submitResp.solved
                      ? `PASSED · +${submitResp.xp_awarded} XP`
                      : `FAILED · ${submitResp.mistake_category.replace(/_/g, " ")}`}
                  </span>
                )}
                {(submitResp?.provider || runResp?.provider) && (
                  <span>· {submitResp?.provider || runResp?.provider}</span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs">
              {bottomTab === "tests" && (
                <>
                  {!submitResp ? (
                    <div className="text-slate-500 py-6 text-center">
                      Edit the buggy code and click <strong>Submit Fix</strong> to run hidden test
                      cases.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {submitResp.tests.map((t, idx) => (
                        <div
                          key={idx}
                          className={`p-2 rounded border ${
                            t.passed
                              ? "border-emerald-500/25 bg-emerald-500/5"
                              : "border-rose-500/30 bg-rose-500/5"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {t.passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            )}
                            <span className="text-slate-800 dark:text-slate-200">{t.name}</span>
                          </div>
                          {!t.passed && t.message && (
                            <pre className="mt-1.5 ml-5 text-[11px] text-rose-400 whitespace-pre-wrap">
                              {t.message}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {bottomTab === "terminal" && (
                <pre className="whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                  {latestTerminal || "No terminal output yet. Click Run or Submit Fix."}
                </pre>
              )}

              {bottomTab === "errors" && (
                <pre className="whitespace-pre-wrap text-rose-400">
                  {latestErrors || "No errors detected."}
                </pre>
              )}

              {bottomTab === "history" && (
                <>
                  {history.length === 0 ? (
                    <div className="text-slate-500 py-6 text-center">
                      No submissions recorded for this challenge yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {history.map((item) => (
                        <div
                          key={item.id}
                          className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111622] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              Attempt #{item.attempt_number} ·{" "}
                              <span
                                className={
                                  item.solved ? "text-emerald-500" : "text-amber-500"
                                }
                              >
                                {item.solved ? "SOLVED" : item.execution_status.toUpperCase()}
                              </span>
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {item.passed_count}/{item.total_tests} tests · {item.duration_ms}ms
                            </span>
                          </div>
                          {item.improvement_summary && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-400">
                              {item.improvement_summary}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: AI Debugging Mentor Console */}
        <aside className="lg:col-span-3 bg-white dark:bg-[#0f131c] overflow-y-auto p-4 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                AI Debugging Mentor
              </h2>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-500">
              Guides, never solves
            </span>
          </div>

          {mentorNotice && (
            <div className="p-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs">
              {mentorNotice}
            </div>
          )}

          {/* Progressive Hint Stepper */}
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-1">
              {HINT_LEVEL_LABELS.map((step) => {
                const unlocked = hintLevel >= step.level;
                return (
                  <div
                    key={step.level}
                    className={`p-1.5 rounded text-center border text-[10px] font-mono ${
                      unlocked
                        ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-500"
                        : "border-slate-200 dark:border-slate-800 text-slate-400"
                    }`}
                  >
                    L{step.level}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleRequestHint}
                disabled={hintLoading || hintLevel >= 4}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium transition-colors"
              >
                {hintLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Lightbulb className="w-3.5 h-3.5" />
                )}
                <span>
                  {hintLevel === 0
                    ? "Ask for Hint"
                    : hintLevel < 4
                    ? `Get Next Hint (L${hintLevel + 1})`
                    : "All 4 Hints Unlocked"}
                </span>
              </button>

              <button
                onClick={handleExplainError}
                disabled={explainLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-50"
                title="Explain latest compiler or test error"
              >
                {explainLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <HelpCircle className="w-3.5 h-3.5" />
                )}
                <span>Explain Error</span>
              </button>
            </div>

            {/* Progressive Hint Cards */}
            {hints.length > 0 && (
              <div className="space-y-2">
                {hints.map((h) => (
                  <div
                    key={h.level}
                    className="p-3 rounded-lg border border-indigo-500/20 bg-indigo-500/5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-indigo-500">
                      <span>
                        Level {h.level} · {h.level_name}
                      </span>
                      <span>{h.ai_powered ? "Groq AI" : "Mentor"}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {h.hint}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Error Explanation */}
          {errorExp && (
            <div className="p-3 rounded-lg border border-rose-500/25 bg-rose-500/5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-rose-500">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Error Diagnosis</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {errorExp.explanation}
              </p>
            </div>
          )}

          {/* Mistake Comparison Insights (Fixed vs Unresolved Bugs) */}
          {submitResp &&
            ((submitResp.fixed_bugs && submitResp.fixed_bugs.length > 0) ||
              (submitResp.unresolved_bugs && submitResp.unresolved_bugs.length > 0)) && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Bug className="w-3.5 h-3.5 text-indigo-500" />
                  Mistake Comparison Insights
                </h3>
                {submitResp.student_improved && !submitResp.solved && (
                  <div className="p-2 rounded border border-emerald-500/25 bg-emerald-500/5 text-[11px] text-emerald-500 font-mono">
                    Progress detected! You fixed part of the challenge.
                  </div>
                )}
                <div className="space-y-1.5">
                  {(submitResp.fixed_bugs || []).map((b) => (
                    <div
                      key={`fixed-${b.bug_id}`}
                      className="p-2 rounded border border-emerald-500/25 bg-emerald-500/5 text-xs space-y-0.5"
                    >
                      <div className="flex items-center gap-1.5 text-emerald-500 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Fixed: {b.title}</span>
                      </div>
                      {b.evidence && (
                        <p className="text-[11px] text-slate-500 pl-5">{b.evidence}</p>
                      )}
                    </div>
                  ))}
                  {(submitResp.unresolved_bugs || []).map((b) => (
                    <div
                      key={`unres-${b.bug_id}`}
                      className="p-2 rounded border border-rose-500/25 bg-rose-500/5 text-xs space-y-0.5"
                    >
                      <div className="flex items-center gap-1.5 text-rose-400 font-medium">
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Unresolved: {b.title}</span>
                      </div>
                      {b.evidence && (
                        <p className="text-[11px] text-slate-500 pl-5">{b.evidence}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Previous Mistakes */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              Your Previous Mistakes
            </h3>
            {ws.previous_mistakes.length === 0 ? (
              <p className="text-[11px] text-slate-500 font-mono">
                No recurring mistakes yet — submit attempts to track patterns.
              </p>
            ) : (
              <div className="space-y-1.5">
                {ws.previous_mistakes.slice(0, 3).map((m) => (
                  <div
                    key={m.category}
                    className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111622] flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-700 dark:text-slate-300 truncate">{m.label}</span>
                    <span className="font-mono text-[11px] text-rose-500 shrink-0 ml-2">
                      {m.count}x
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Related Concepts */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              Related Concepts
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {ws.related_concepts.map((concept) => (
                <span
                  key={concept}
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300"
                >
                  {concept}
                </span>
              ))}
            </div>
          </div>

          {/* Gated Learning Review (Only after Solved or >= 3 Attempts) */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Learning Review
              </h3>
              {ws.can_review_solution ? (
                <Unlock className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-400" />
              )}
            </div>
            {reviewFiles ? (
              <div className="space-y-2">
                {bugExplanations.length > 0 && (
                  <div className="p-2.5 rounded border border-indigo-500/25 bg-indigo-500/5 space-y-1">
                    <div className="text-[11px] font-mono text-indigo-400 font-semibold">
                      Bug Explanations
                    </div>
                    <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                      {bugExplanations.map((exp, idx) => (
                        <li key={idx}>• {exp}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {Object.entries(reviewFiles).map(([path, code]) => (
                  <div
                    key={path}
                    className="rounded border border-emerald-500/30 bg-slate-950 text-slate-100 overflow-hidden"
                  >
                    <div className="px-2.5 py-1 bg-emerald-500/10 text-[11px] font-mono text-emerald-400">
                      Reference: {path}
                    </div>
                    <pre className="p-2.5 text-[11px] font-mono overflow-x-auto max-h-52">
                      {code}
                    </pre>
                  </div>
                ))}
              </div>
            ) : (
              <button
                onClick={handleUnlockReview}
                disabled={!ws.can_review_solution || reviewLoading}
                className="w-full py-2 px-3 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45"
              >
                {reviewLoading
                  ? "Loading Review..."
                  : ws.can_review_solution
                  ? "Open Learning Review (Reference Solution)"
                  : `Solve or make ${Math.max(0, 3 - ws.attempts)} more attempt(s) to unlock`}
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
