import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  FileText,
  History,
  Lightbulb,
  MessageSquare,
  Play,
  RotateCcw,
  Send,
  Terminal,
  XCircle,
} from "lucide-react";
import { arenaService } from "../services/arenaService";
import type {
  ProblemDetail,
  RunCodeResponse,
  SubmissionRecord,
  SupportedLanguage,
} from "../types/api";
import { DifficultyBadge } from "../components/common/DifficultyBadge";
import { useTheme } from "../context/ThemeContext";

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  python: "Python 3",
  javascript: "JavaScript (Node)",
  java: "Java 17",
  cpp: "C++17",
};

const MONACO_LANG_MAP: Record<SupportedLanguage, string> = {
  python: "python",
  javascript: "javascript",
  java: "java",
  cpp: "cpp",
};

export const ProblemWorkspacePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { theme } = useTheme();

  const [problem, setProblem] = useState<ProblemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<SupportedLanguage>("python");
  const [codeByLang, setCodeByLang] = useState<Record<string, string>>({});

  // Left panel tabs
  const [leftTab, setLeftTab] = useState<
    "statement" | "editorial" | "submissions" | "discussion"
  >("statement");
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [discTitle, setDiscTitle] = useState("");
  const [discContent, setDiscContent] = useState("");

  // Right bottom panel tabs
  const [bottomTab, setBottomTab] = useState<"testcases" | "custom" | "output">("testcases");
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [customInput, setCustomInput] = useState("");

  // Execution state
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execResult, setExecResult] = useState<RunCodeResponse | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmissionRecord | null>(null);
  const [execError, setExecError] = useState<string | null>(null);

  // Resizable layout state (percentages)
  const [leftWidthPct, setLeftWidthPct] = useState(44);
  const [editorHeightPct, setEditorHeightPct] = useState(62);
  const containerRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    arenaService
      .getProblem(slug)
      .then((detail) => {
        setProblem(detail);
        setCodeByLang(detail.starter_code);
        if (detail.sample_test_cases.length > 0) {
          setCustomInput(detail.sample_test_cases[0].input);
        }
        return arenaService.listSubmissions(detail.id);
      })
      .then(setSubmissions)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const startHorizontalDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const onMove = (ev: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setLeftWidthPct(Math.max(28, Math.min(65, pct)));
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, []);

  const startVerticalDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const onMove = (ev: MouseEvent) => {
      if (!rightColRef.current) return;
      const rect = rightColRef.current.getBoundingClientRect();
      const pct = ((ev.clientY - rect.top) / rect.height) * 100;
      setEditorHeightPct(Math.max(30, Math.min(82, pct)));
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, []);

  const currentCode = codeByLang[language] ?? "";

  const handleReset = () => {
    if (!problem) return;
    setCodeByLang((prev) => ({
      ...prev,
      [language]: problem.starter_code[language] || "",
    }));
  };

  const handleRun = async () => {
    if (!problem) return;
    setRunning(true);
    setExecError(null);
    setSubmitResult(null);
    setBottomTab("output");
    try {
      const res = await arenaService.runCode({
        problem_id: problem.id,
        language,
        code: currentCode,
        custom_input: bottomTab === "custom" ? customInput : undefined,
      });
      setExecResult(res);
    } catch (err: any) {
      setExecError(err.message || "Execution failed");
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!problem) return;
    setSubmitting(true);
    setExecError(null);
    setExecResult(null);
    setBottomTab("output");
    try {
      const rec = await arenaService.submitCode({
        problem_id: problem.id,
        language,
        code: currentCode,
      });
      setSubmitResult(rec);
      setSubmissions((prev) => [rec, ...prev]);
      if (rec.verdict === "Accepted") {
        setProblem((p) => (p ? { ...p, status: "solved" } : p));
      } else {
        setProblem((p) =>
          p && p.status === "unsolved" ? { ...p, status: "attempted" } : p
        );
      }
    } catch (err: any) {
      setExecError(err.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookmark = async () => {
    if (!problem) return;
    const res = await arenaService.toggleBookmark(problem.id);
    setProblem({ ...problem, bookmarked: res.bookmarked });
  };

  const handleAddDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problem || !discTitle.trim() || !discContent.trim()) return;
    const post = await arenaService.addDiscussion(problem.id, discTitle, discContent);
    setProblem({ ...problem, discussions: [post, ...problem.discussions] });
    setDiscTitle("");
    setDiscContent("");
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex items-center justify-center text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500 mb-3">Problem not found.</p>
        <Link to="/arena" className="text-indigo-500 hover:underline text-sm">
          Back to Coding Arena
        </Link>
      </div>
    );
  }

  const activeResult = submitResult || execResult;

  return (
    <div
      ref={containerRef}
      className="h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row overflow-hidden bg-slate-50 dark:bg-[#0b0e14]"
    >
      {/* LEFT PANEL */}
      <div
        style={{ width: `${leftWidthPct}%` }}
        className="hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] min-w-[300px]"
      >
        {/* Left Tabs */}
        <div className="h-11 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto">
            <Link
              to="/arena"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 mr-1"
              title="Back to Arena"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            {[
              { id: "statement", label: "Description", icon: FileText },
              { id: "editorial", label: "Editorial", icon: BookOpen },
              { id: "submissions", label: "Submissions", icon: History },
              { id: "discussion", label: "Discussion", icon: MessageSquare },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setLeftTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    leftTab === tab.id
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={handleBookmark}
            className={`p-1.5 rounded-md ${
              problem.bookmarked ? "text-amber-500" : "text-slate-400 hover:text-slate-200"
            }`}
            title="Bookmark problem"
          >
            <Bookmark className={`w-4 h-4 ${problem.bookmarked ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Left Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {leftTab === "statement" && (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                    {problem.number}. {problem.title}
                  </h1>
                  {problem.status === "solved" && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Solved
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <DifficultyBadge difficulty={problem.difficulty} />
                  {problem.topics.map((t) => (
                    <span
                      key={t}
                      className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      {t}
                    </span>
                  ))}
                  <span className="text-xs font-mono text-indigo-500 ml-auto">
                    +{problem.xp_reward} XP
                  </span>
                </div>
              </div>

              <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
                {problem.statement}
              </div>

              {/* Examples */}
              <div className="space-y-3">
                {problem.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14] space-y-1.5 font-mono text-xs"
                  >
                    <div className="text-slate-500 font-sans font-semibold text-xs">
                      Example {i + 1}
                    </div>
                    <div>
                      <span className="text-slate-500">Input: </span>
                      <pre className="inline whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                        {ex.input}
                      </pre>
                    </div>
                    <div>
                      <span className="text-slate-500">Output: </span>
                      <span className="text-emerald-600 dark:text-emerald-400">{ex.output}</span>
                    </div>
                    {ex.explanation && (
                      <div className="font-sans text-slate-500 pt-1">{ex.explanation}</div>
                    )}
                  </div>
                ))}
              </div>

              {/* Constraints */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Constraints
                </h3>
                <ul className="space-y-1 font-mono text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {problem.constraints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              {/* Hints */}
              {problem.hints.length > 0 && (
                <div className="space-y-2 pt-2">
                  {problem.hints.map((hint, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
                    >
                      <button
                        onClick={() =>
                          setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span className="flex items-center gap-2">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                          Hint {idx + 1}
                        </span>
                        {openHints[idx] ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>
                      {openHints[idx] && (
                        <div className="p-3.5 text-xs text-slate-600 dark:text-slate-300">
                          {hint}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {leftTab === "editorial" && (
            <div className="space-y-3">
              <h2 className="text-base font-semibold">Editorial & Approach</h2>
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14] whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
                {problem.editorial || "Editorial coming soon."}
              </div>
            </div>
          )}

          {leftTab === "submissions" && (
            <div className="space-y-3">
              <h2 className="text-base font-semibold">Your Submissions</h2>
              {submissions.length === 0 ? (
                <p className="text-xs text-slate-500">No submissions for this problem yet.</p>
              ) : (
                <div className="space-y-2">
                  {submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <span
                          className={`text-xs font-semibold ${
                            sub.verdict === "Accepted" ? "text-emerald-500" : "text-rose-500"
                          }`}
                        >
                          {sub.verdict}
                        </span>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {sub.language} · {sub.passed_count}/{sub.total_count} cases ·{" "}
                          {sub.execution_time_ms} ms
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setLanguage(sub.language as SupportedLanguage);
                          setCodeByLang((prev) => ({ ...prev, [sub.language]: sub.code }));
                        }}
                        className="text-xs text-indigo-500 hover:underline"
                      >
                        Load Code
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {leftTab === "discussion" && (
            <div className="space-y-4">
              <form onSubmit={handleAddDiscussion} className="space-y-2">
                <input
                  type="text"
                  value={discTitle}
                  onChange={(e) => setDiscTitle(e.target.value)}
                  placeholder="Discussion title..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
                />
                <textarea
                  rows={3}
                  value={discContent}
                  onChange={(e) => setDiscContent(e.target.value)}
                  placeholder="Share your approach or time/space complexity notes..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                >
                  Post Comment
                </button>
              </form>

              <div className="space-y-3">
                {problem.discussions.length === 0 ? (
                  <p className="text-xs text-slate-500">No discussions yet. Start the thread!</p>
                ) : (
                  problem.discussions.map((d) => (
                    <div
                      key={d.id}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{d.title}</span>
                        <span className="font-mono text-slate-500">@{d.author}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{d.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Horizontal Resize Handle */}
      <div
        onMouseDown={startHorizontalDrag}
        className="hidden lg:block w-1.5 cursor-col-resize bg-slate-200 dark:bg-slate-800 hover:bg-indigo-500 transition-colors shrink-0"
        title="Drag to resize panels"
      />

      {/* RIGHT PANEL: Editor + Console */}
      <div
        ref={rightColRef}
        className="flex-1 flex flex-col min-w-0 min-h-0"
      >
        {/* Editor Toolbar */}
        <div className="h-11 px-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
            >
              {problem.supported_languages.map((lang) => (
                <option key={lang} value={lang}>
                  {LANGUAGE_LABELS[lang]}
                </option>
              ))}
            </select>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Reset to starter code"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRun}
              disabled={running || submitting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-emerald-500" />
              <span>{running ? "Running..." : "Run Code"}</span>
            </button>
            <button
              onClick={handleSubmit}
              disabled={running || submitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Evaluating..." : "Submit"}</span>
            </button>
          </div>
        </div>

        {/* Monaco Editor */}
        <div style={{ height: `${editorHeightPct}%` }} className="min-h-[180px]">
          <Editor
            height="100%"
            language={MONACO_LANG_MAP[language]}
            theme={theme === "dark" ? "vs-dark" : "light"}
            value={currentCode}
            onChange={(val) =>
              setCodeByLang((prev) => ({ ...prev, [language]: val ?? "" }))
            }
            options={{
              fontSize: 14,
              fontFamily: "JetBrains Mono, monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 4,
              insertSpaces: true,
              wordWrap: "on",
              padding: { top: 12 },
            }}
          />
        </div>

        {/* Vertical Resize Handle */}
        <div
          onMouseDown={startVerticalDrag}
          className="h-1.5 cursor-row-resize bg-slate-200 dark:bg-slate-800 hover:bg-indigo-500 transition-colors shrink-0"
          title="Drag to resize console"
        />

        {/* Bottom Panel: Test Cases / Custom Input / Execution Output */}
        <div className="flex-1 min-h-[140px] flex flex-col bg-white dark:bg-[#0f131c] overflow-hidden">
          <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
            {[
              { id: "testcases", label: "Test Cases" },
              { id: "custom", label: "Custom Input" },
              { id: "output", label: "Execution Output" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setBottomTab(t.id as any)}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  bottomTab === t.id
                    ? "bg-indigo-500/10 text-indigo-500"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-xs">
            {bottomTab === "testcases" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  {problem.sample_test_cases.map((tc, idx) => (
                    <button
                      key={tc.id}
                      onClick={() => setSelectedCaseIdx(idx)}
                      className={`px-2.5 py-1 rounded-md font-mono ${
                        selectedCaseIdx === idx
                          ? "bg-slate-200 dark:bg-slate-800 font-semibold"
                          : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      Case {idx + 1}
                    </button>
                  ))}
                </div>
                {problem.sample_test_cases[selectedCaseIdx] && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0b0e14] border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] uppercase text-slate-500 mb-1">Input</div>
                      <pre className="whitespace-pre-wrap">
                        {problem.sample_test_cases[selectedCaseIdx].input}
                      </pre>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0b0e14] border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] uppercase text-slate-500 mb-1">
                        Expected Output
                      </div>
                      <pre className="whitespace-pre-wrap text-emerald-500">
                        {problem.sample_test_cases[selectedCaseIdx].expected_output}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            )}

            {bottomTab === "custom" && (
              <div className="space-y-2">
                <label className="text-slate-500 font-medium block">
                  Standard Input (stdin)
                </label>
                <textarea
                  rows={4}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-full p-2.5 rounded-lg font-mono border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
                  placeholder="Enter custom stdin..."
                />
              </div>
            )}

            {bottomTab === "output" && (
              <div className="space-y-3">
                {execError && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400">
                    {execError}
                  </div>
                )}

                {!activeResult && !execError && (
                  <div className="flex items-center gap-2 text-slate-500 py-4">
                    <Terminal className="w-4 h-4" />
                    <span>Run or Submit your code to see execution metrics and verdicts.</span>
                  </div>
                )}

                {activeResult && (
                  <>
                    <div className="flex flex-wrap items-center gap-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                          activeResult.verdict === "Accepted" || activeResult.verdict === "Executed"
                            ? "text-emerald-500"
                            : "text-rose-500"
                        }`}
                      >
                        {activeResult.verdict === "Accepted" || activeResult.verdict === "Executed" ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        {activeResult.verdict}
                      </span>
                      <span className="font-mono text-slate-500">
                        {activeResult.passed_count}/{activeResult.total_count} passed
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                        <Clock className="w-3.5 h-3.5" /> {activeResult.execution_time_ms} ms
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                        <Cpu className="w-3.5 h-3.5" />{" "}
                        {(activeResult.memory_kb / 1024).toFixed(1)} MB
                      </span>
                      {submitResult && submitResult.xp_awarded > 0 && (
                        <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 font-mono">
                          +{submitResult.xp_awarded} XP Earned!
                        </span>
                      )}
                    </div>

                    {activeResult.compile_error && (
                      <pre className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 font-mono whitespace-pre-wrap">
                        {activeResult.compile_error}
                      </pre>
                    )}

                    <div className="space-y-2">
                      {activeResult.results.map((r, i) => (
                        <div
                          key={r.test_case_id + i}
                          className={`p-2.5 rounded-lg border font-mono ${
                            r.passed
                              ? "border-emerald-500/20 bg-emerald-500/5"
                              : "border-rose-500/20 bg-rose-500/5"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold">
                              Case {i + 1} {!r.is_sample && "(Hidden)"}
                            </span>
                            <span className={r.passed ? "text-emerald-500" : "text-rose-500"}>
                              {r.passed ? "PASSED" : "FAILED"} · {r.execution_time_ms} ms
                            </span>
                          </div>
                          {r.is_sample && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] mt-1">
                              <div>
                                <span className="text-slate-500">Input: </span>
                                {r.input}
                              </div>
                              <div>
                                <span className="text-slate-500">Expected: </span>
                                {r.expected_output}
                              </div>
                              <div>
                                <span className="text-slate-500">Actual: </span>
                                {r.actual_output}
                              </div>
                            </div>
                          )}
                          {r.stderr && (
                            <pre className="text-[11px] text-rose-400 mt-1 whitespace-pre-wrap">
                              {r.stderr}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
