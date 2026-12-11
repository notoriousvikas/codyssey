import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileCode2,
  FilePlus2,
  FlaskConical,
  Folder,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  Unlock,
  X,
  XCircle,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { devlabsService } from "../services/devlabsService";
import type {
  RunWorkspaceResponse,
  TestResultItem,
  TestWorkspaceResponse,
  WorkspaceDetail,
} from "../types/devlabs";

function monacoLangFor(path: string, fallback: string): string {
  if (path.endsWith(".py")) return "python";
  if (path.endsWith(".js") || path.endsWith(".mjs") || path.endsWith(".cjs")) return "javascript";
  if (path.endsWith(".ts")) return "typescript";
  if (path.endsWith(".json")) return "json";
  if (path.endsWith(".md")) return "markdown";
  return fallback || "javascript";
}

export const DevWorkspacePage: React.FC = () => {
  const { techId = "node-express", kind = "exercise", itemId = "" } = useParams<{
    techId: string;
    kind: "exercise" | "project";
    itemId: string;
  }>();
  const { theme } = useTheme();

  const [ws, setWs] = useState<WorkspaceDetail | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string>("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Left pane tabs
  const [guideTab, setGuideTab] = useState<"guide" | "milestones" | "hints" | "solution">("guide");
  // Bottom pane tabs
  const [consoleTab, setConsoleTab] = useState<"tests" | "output" | "http">("tests");

  // Execution state
  const [running, setRunning] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResp, setTestResp] = useState<TestWorkspaceResponse | null>(null);
  const [runResp, setRunResp] = useState<RunWorkspaceResponse | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [terminalLog, setTerminalLog] = useState<string>("");

  // New file input
  const [addingFile, setAddingFile] = useState(false);
  const [newFilePath, setNewFilePath] = useState("");

  // HTTP tester state
  const [reqMethod, setReqMethod] = useState("GET");
  const [reqUrl, setReqUrl] = useState("/health");
  const [reqHeaders, setReqHeaders] = useState("{}");
  const [reqBody, setReqBody] = useState('{\n  "name": "Keyboard",\n  "price": 99\n}');

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await devlabsService.getWorkspace(techId, kind, itemId);
      setWs(data);
      setFiles(data.files);
      const keys = Object.keys(data.files).sort();
      setOpenTabs(keys.slice(0, 4));
      setActiveFile(keys[0] || "");
      setDirty(false);
      setGuideTab(kind === "project" ? "milestones" : "guide");
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : "Failed to load workspace");
    } finally {
      setLoading(false);
    }
  }, [techId, kind, itemId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Ping time spent every 30s while workspace is open
  useEffect(() => {
    if (!ws) return;
    const timer = window.setInterval(() => {
      devlabsService.pingTime(techId, kind, itemId, 30).catch(() => {});
    }, 30000);
    return () => window.clearInterval(timer);
  }, [ws, techId, kind, itemId]);

  // Debounced auto-save
  const saveTimerRef = useRef<number | null>(null);
  const handleCodeChange = (val: string | undefined) => {
    if (!activeFile) return;
    const next = { ...files, [activeFile]: val ?? "" };
    setFiles(next);
    setDirty(true);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      setSaving(true);
      devlabsService
        .saveWorkspace(techId, kind, itemId, next)
        .then(() => setDirty(false))
        .catch(() => {})
        .finally(() => setSaving(false));
    }, 1800);
  };

  const handleManualSave = async () => {
    setSaving(true);
    try {
      await devlabsService.saveWorkspace(techId, kind, itemId, files);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Reset all workspace files back to the starter template?")) return;
    const res = await devlabsService.resetWorkspace(techId, kind, itemId);
    setFiles(res.files);
    const keys = Object.keys(res.files).sort();
    setOpenTabs(keys.slice(0, 4));
    setActiveFile(keys[0] || "");
    setDirty(false);
    setTestResp(null);
    setTerminalLog("Workspace reset to starter files.");
  };

  const handleCreateFile = () => {
    const cleaned = newFilePath.trim().replace(/^\/+/, "");
    if (!cleaned || files[cleaned] !== undefined) {
      setAddingFile(false);
      setNewFilePath("");
      return;
    }
    const next = { ...files, [cleaned]: "" };
    setFiles(next);
    if (!openTabs.includes(cleaned)) setOpenTabs([...openTabs, cleaned]);
    setActiveFile(cleaned);
    setDirty(true);
    setAddingFile(false);
    setNewFilePath("");
  };

  const handleDeleteFile = (path: string) => {
    if (Object.keys(files).length <= 1) return;
    if (!window.confirm(`Delete ${path}?`)) return;
    const next = { ...files };
    delete next[path];
    setFiles(next);
    const nextTabs = openTabs.filter((t) => t !== path);
    setOpenTabs(nextTabs);
    if (activeFile === path) {
      setActiveFile(nextTabs[0] || Object.keys(next)[0] || "");
    }
    setDirty(true);
  };

  const handleRun = async () => {
    setRunning(true);
    setExecError(null);
    setConsoleTab("output");
    try {
      const res = await devlabsService.runWorkspace(techId, kind, itemId, {
        files,
        mode: "run",
      });
      setRunResp(res);
      setDirty(false);
      setTerminalLog(
        `[run · ${res.provider || "sandbox"} · ${res.status} · ${res.duration_ms ?? 0}ms]\n${res.output || "(no output)"}`
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Execution failed";
      setExecError(msg);
      setTerminalLog(`[error] ${msg}`);
    } finally {
      setRunning(false);
    }
  };

  const handleSendHttp = async () => {
    setRunning(true);
    setExecError(null);
    setConsoleTab("http");
    let headers: Record<string, string> = {};
    try {
      headers = reqHeaders.trim() ? JSON.parse(reqHeaders) : {};
    } catch {
      setExecError("Request headers must be valid JSON");
      setRunning(false);
      return;
    }
    try {
      const res = await devlabsService.runWorkspace(techId, kind, itemId, {
        files,
        mode: "request",
        requests: [
          {
            method: reqMethod,
            url: reqUrl.startsWith("/") ? reqUrl : `/${reqUrl}`,
            headers,
            body: ["POST", "PUT", "PATCH"].includes(reqMethod) ? reqBody : undefined,
          },
        ],
      });
      setRunResp(res);
      setDirty(false);
      if (res.output) setTerminalLog(res.output);
    } catch (e: unknown) {
      setExecError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setRunning(false);
    }
  };

  const handleTest = async (milestoneId?: string | null) => {
    setTesting(true);
    setExecError(null);
    setConsoleTab("tests");
    try {
      const res = await devlabsService.testWorkspace(techId, kind, itemId, files, milestoneId);
      setTestResp(res);
      setDirty(false);
      setTerminalLog(
        `[tests · ${res.provider || "sandbox"} · ${res.passed}/${res.total} passed · ${res.duration_ms ?? 0}ms]\n${res.output || ""}`
      );
      // Update local workspace progress & milestone statuses
      setWs((prev) => {
        if (!prev) return prev;
        const next: WorkspaceDetail = {
          ...prev,
          attempts: res.attempts,
          can_reveal_solution: res.attempts >= 3 || res.item_status === "completed",
          progress: { ...prev.progress, status: res.item_status, attempts: res.attempts },
          explanation: res.explanation ?? prev.explanation,
          solution_files: res.solution_files ?? prev.solution_files,
        };
        if (res.milestones && prev.milestones) {
          next.milestones = prev.milestones.map((m) => ({
            ...m,
            status: res.milestones?.[m.id] || m.status,
          }));
        }
        return next;
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Test execution failed";
      setExecError(msg);
      setTerminalLog(`[error] ${msg}`);
    } finally {
      setTesting(false);
    }
  };

  const handleRevealSolution = async () => {
    try {
      const res = await devlabsService.revealSolution(techId, itemId);
      setWs((prev) =>
        prev
          ? {
              ...prev,
              explanation: res.explanation,
              solution_files: res.solution_files,
            }
          : prev
      );
      setGuideTab("solution");
    } catch (e: unknown) {
      setExecError(e instanceof Error ? e.message : "Unable to reveal solution yet");
    }
  };

  // Group files by folder for explorer
  const fileTree = useMemo(() => {
    const paths = Object.keys(files).sort();
    const groups: Record<string, string[]> = { "": [] };
    for (const p of paths) {
      const idx = p.lastIndexOf("/");
      const dir = idx === -1 ? "" : p.slice(0, idx);
      if (!groups[dir]) groups[dir] = [];
      groups[dir].push(p);
    }
    return groups;
  }, [files]);

  if (loading) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex items-center justify-center text-sm font-mono text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading developer workspace...
      </div>
    );
  }

  if (loadError || !ws) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="p-4 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm">
          {loadError || "Workspace not found."}
        </div>
      </div>
    );
  }

  const displayedTests: TestResultItem[] = testResp?.tests || ws.tests || [];

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0b0e14]">
      {/* Top IDE Toolbar */}
      <div className="h-12 px-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={kind === "project" ? "/labs/projects" : `/labs/tech/${techId}`}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {ws.title}
              </h1>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-600 dark:text-slate-300 shrink-0">
                {ws.tech.short}
              </span>
              {ws.progress.status === "completed" && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-mono shrink-0">
                  <CheckCircle2 className="w-3 h-3" /> Completed
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline text-[11px] font-mono text-slate-400 mr-1">
            {saving ? "Saving..." : dirty ? "Unsaved" : "Saved"}
          </span>
          <button
            onClick={handleManualSave}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Save workspace"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Reset workspace to starter files"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            onClick={handleRun}
            disabled={running || testing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-medium disabled:opacity-50"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            Run
          </button>
          <button
            onClick={() => handleTest(null)}
            disabled={running || testing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium disabled:opacity-50"
          >
            {testing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FlaskConical className="w-3.5 h-3.5" />
            )}
            {kind === "project" ? "Final Evaluation" : "Run Tests"}
          </button>
        </div>
      </div>

      {/* Main 3-Pane IDE Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT PANE: Problem / Project Specification */}
        <aside className="w-80 lg:w-96 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex flex-col min-h-0">
          <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-medium shrink-0">
            <button
              onClick={() => setGuideTab("guide")}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                guideTab === "guide"
                  ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {kind === "project" ? "Overview & API" : "Problem"}
            </button>
            {kind === "project" && (
              <button
                onClick={() => setGuideTab("milestones")}
                className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                  guideTab === "milestones"
                    ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Milestones
              </button>
            )}
            {kind === "exercise" && (
              <>
                <button
                  onClick={() => setGuideTab("hints")}
                  className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                    guideTab === "hints"
                      ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Hints
                </button>
                <button
                  onClick={() => setGuideTab("solution")}
                  className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                    guideTab === "solution"
                      ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Solution
                </button>
              </>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs leading-relaxed">
            {guideTab === "guide" && (
              <>
                {ws.statement && (
                  <div className="whitespace-pre-wrap text-slate-700 dark:text-slate-300 font-sans">
                    {ws.statement}
                  </div>
                )}
                {ws.overview && (
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Overview</h3>
                      <p className="text-slate-600 dark:text-slate-400">{ws.overview}</p>
                    </div>
                    {ws.use_case && (
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Real-World Use Case</h3>
                        <p className="text-slate-600 dark:text-slate-400">{ws.use_case}</p>
                      </div>
                    )}
                    {ws.architecture && (
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Recommended Architecture</h3>
                        <p className="text-slate-600 dark:text-slate-400">{ws.architecture}</p>
                      </div>
                    )}
                  </div>
                )}

                {ws.requirements && ws.requirements.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Requirements</h3>
                    <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {ws.requirements.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {ws.api && ws.api.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Expected API Contract</h3>
                    <div className="space-y-1.5 font-mono text-[11px]">
                      {ws.api.map((ep, i) => (
                        <div
                          key={i}
                          className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14]"
                        >
                          <span className="font-bold text-indigo-500 mr-2">{ep.method}</span>
                          <span className="text-slate-900 dark:text-white">{ep.path}</span>
                          <div className="text-slate-500 font-sans mt-0.5">{ep.desc}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {ws.run_help && (
                  <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14] text-[11px] text-slate-500">
                    {ws.run_help}
                  </div>
                )}
              </>
            )}

            {guideTab === "milestones" && ws.milestones && (
              <div className="space-y-3">
                <p className="text-slate-500">
                  Build and verify each milestone progressively, then click{" "}
                  <strong className="text-slate-800 dark:text-slate-200">Final Evaluation</strong> to pass the full project.
                </p>
                {ws.milestones.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-md border space-y-2.5 ${
                      m.status === "completed"
                        ? "border-emerald-500/40 bg-emerald-500/5"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0b0e14]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        {m.status === "completed" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="font-semibold text-slate-900 dark:text-white">{m.title}</div>
                      </div>
                      <span className="font-mono text-[10px] text-amber-500 shrink-0">+{m.xp} XP</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{m.description}</p>
                    <ul className="space-y-1 text-[11px] text-slate-500 list-disc pl-4">
                      {m.tasks.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                    <button
                      onClick={() => handleTest(m.id)}
                      disabled={testing || running}
                      className="w-full py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium disabled:opacity-50"
                    >
                      Test {m.id.toUpperCase()}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {guideTab === "hints" && (
              <div className="space-y-2.5">
                {(ws.hints || []).map((h, i) => (
                  <div
                    key={i}
                    className="p-3 rounded border border-amber-500/30 bg-amber-500/5 text-slate-700 dark:text-slate-300 flex gap-2"
                  >
                    <HelpCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            )}

            {guideTab === "solution" && (
              <div className="space-y-4">
                {ws.explanation ? (
                  <>
                    <div className="p-3 rounded border border-emerald-500/30 bg-emerald-500/5 whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                      {ws.explanation}
                    </div>
                    {ws.solution_files && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            Reference Solution Files
                          </span>
                          <button
                            onClick={() => {
                              setFiles(ws.solution_files!);
                              const k = Object.keys(ws.solution_files!).sort();
                              setOpenTabs(k.slice(0, 4));
                              setActiveFile(k[0] || "");
                              setDirty(true);
                            }}
                            className="text-[11px] font-mono text-indigo-500 hover:underline"
                          >
                            Load into Editor
                          </button>
                        </div>
                        {Object.entries(ws.solution_files).map(([fp, code]) => (
                          <div key={fp} className="rounded border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              {fp}
                            </div>
                            <pre className="p-2.5 bg-slate-50 dark:bg-[#0b0e14] font-mono text-[11px] overflow-x-auto text-slate-800 dark:text-slate-200">
                              {code}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-4 rounded border border-slate-200 dark:border-slate-800 text-center space-y-3">
                    <Unlock className="w-6 h-6 text-slate-400 mx-auto" />
                    <p className="text-slate-500">
                      Complete the exercise to unlock the full explanation and reference solution — or reveal it after 3 test attempts (half XP).
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      Attempts: {ws.attempts || 0} / 3
                    </p>
                    {ws.can_reveal_solution && (
                      <button
                        onClick={handleRevealSolution}
                        className="px-3 py-1.5 rounded bg-slate-800 text-white text-xs font-medium"
                      >
                        Reveal Solution
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER + BOTTOM: Explorer + Monaco Editor + Execution Panel */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Upper row: File Explorer + Editor */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* File Explorer */}
            <div className="w-52 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0c1018] flex flex-col">
              <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500">
                <span>Explorer</span>
                <button
                  onClick={() => setAddingFile(true)}
                  className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  title="New file (e.g. routes/users.js)"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {addingFile && (
                <div className="p-2 border-b border-slate-200 dark:border-slate-800 flex gap-1">
                  <input
                    autoFocus
                    value={newFilePath}
                    onChange={(e) => setNewFilePath(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreateFile();
                      if (e.key === "Escape") setAddingFile(false);
                    }}
                    placeholder="routes/items.js"
                    className="flex-1 min-w-0 px-2 py-1 text-xs font-mono rounded border border-indigo-500 bg-white dark:bg-[#0b0e14] text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div className="flex-1 overflow-y-auto py-2 px-1.5 space-y-2 text-xs font-mono">
                {Object.entries(fileTree).map(([dir, paths]) => (
                  <div key={dir || "root"}>
                    {dir && (
                      <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] text-slate-500">
                        <Folder className="w-3.5 h-3.5 text-amber-500/80" />
                        <span className="truncate">{dir}/</span>
                      </div>
                    )}
                    {paths.map((p) => {
                      const name = dir ? p.slice(dir.length + 1) : p;
                      const isActive = activeFile === p;
                      return (
                        <div
                          key={p}
                          className={`group flex items-center justify-between rounded px-2 py-1 cursor-pointer ${
                            dir ? "pl-5" : ""
                          } ${
                            isActive
                              ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
                          }`}
                          onClick={() => {
                            setActiveFile(p);
                            if (!openTabs.includes(p)) setOpenTabs([...openTabs, p]);
                          }}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                            <span className="truncate">{name}</span>
                          </div>
                          {Object.keys(files).length > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteFile(p);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-500"
                              title="Delete file"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Editor Column */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              {/* Editor Tabs */}
              <div className="h-9 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0d111a] flex items-center overflow-x-auto shrink-0">
                {openTabs.map((tab) => {
                  const isActive = activeFile === tab;
                  return (
                    <div
                      key={tab}
                      onClick={() => setActiveFile(tab)}
                      className={`h-full px-3 flex items-center gap-2 text-xs font-mono border-r border-slate-200 dark:border-slate-800 cursor-pointer shrink-0 ${
                        isActive
                          ? "bg-white dark:bg-[#1e1e1e] text-slate-900 dark:text-white border-t-2 border-t-indigo-500"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      <span>{tab}</span>
                      {openTabs.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const next = openTabs.filter((t) => t !== tab);
                            setOpenTabs(next);
                            if (activeFile === tab) setActiveFile(next[0] || "");
                          }}
                          className="hover:text-rose-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Monaco Editor */}
              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  language={monacoLangFor(activeFile, ws.language)}
                  value={files[activeFile] ?? ""}
                  onChange={handleCodeChange}
                  theme={theme === "dark" ? "vs-dark" : "light"}
                  options={{
                    fontSize: 13,
                    fontFamily: "JetBrains Mono, monospace",
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    tabSize: 2,
                    automaticLayout: true,
                    padding: { top: 10 },
                  }}
                />
              </div>
            </div>
          </div>

          {/* BOTTOM PANEL: Test Results / Terminal / HTTP Tester */}
          <div className="h-64 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex flex-col">
            <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setConsoleTab("tests")}
                  className={`px-2.5 py-1 rounded font-medium flex items-center gap-1.5 ${
                    consoleTab === "tests"
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  Test Results
                  {testResp && (
                    <span
                      className={`font-mono text-[11px] ${
                        testResp.all_passed ? "text-emerald-500" : "text-rose-500"
                      }`}
                    >
                      ({testResp.passed}/{testResp.total})
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setConsoleTab("output")}
                  className={`px-2.5 py-1 rounded font-medium flex items-center gap-1.5 ${
                    consoleTab === "output"
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Terminal
                </button>
                {ws.can_send_requests && (
                  <button
                    onClick={() => setConsoleTab("http")}
                    className={`px-2.5 py-1 rounded font-medium flex items-center gap-1.5 ${
                      consoleTab === "http"
                        ? "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white"
                        : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    API Tester
                  </button>
                )}
              </div>

              {testResp?.xp_awarded ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 font-mono text-[11px] font-semibold">
                  <Sparkles className="w-3 h-3" /> +{testResp.xp_awarded} XP Earned!
                </span>
              ) : null}
            </div>

            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {execError && (
                <div className="mb-3 p-2.5 rounded border border-rose-500/30 bg-rose-500/10 text-rose-400 font-mono">
                  {execError}
                </div>
              )}

              {consoleTab === "tests" && (
                <div className="space-y-2">
                  {testResp?.project_complete && (
                    <div className="p-2.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 font-medium">
                      Project Complete! All milestones and final evaluation tests passed.
                    </div>
                  )}
                  {displayedTests.length === 0 ? (
                    <div className="text-slate-500 font-mono py-6 text-center">
                      Click "Run Tests" to execute the automated test suite against your workspace.
                    </div>
                  ) : (
                    displayedTests.map((t, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded border border-slate-200 dark:border-slate-800/90 bg-slate-50 dark:bg-[#0b0e14] flex items-start gap-2.5"
                      >
                        {t.passed === true ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : t.passed === false ? (
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-mono text-slate-900 dark:text-slate-100">
                            <span className="text-slate-400 mr-1.5">[{t.file}]</span>
                            {t.name}
                          </div>
                          {t.message && (
                            <pre className="mt-1 text-[11px] font-mono text-rose-400 whitespace-pre-wrap">
                              {t.message}
                            </pre>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {consoleTab === "output" && (
                <pre className="font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {terminalLog || "Run your code or tests to inspect live stdout/stderr output."}
                </pre>
              )}

              {consoleTab === "http" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <select
                        value={reqMethod}
                        onChange={(e) => setReqMethod(e.target.value)}
                        className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] font-mono font-semibold"
                      >
                        {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                      <input
                        value={reqUrl}
                        onChange={(e) => setReqUrl(e.target.value)}
                        placeholder="/health"
                        className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] font-mono"
                      />
                      <button
                        onClick={handleSendHttp}
                        disabled={running || testing}
                        className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-50"
                      >
                        Send
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <textarea
                        rows={4}
                        value={reqHeaders}
                        onChange={(e) => setReqHeaders(e.target.value)}
                        placeholder='{"Authorization": "Bearer ..."}'
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] font-mono text-[11px]"
                      />
                      <textarea
                        rows={4}
                        value={reqBody}
                        onChange={(e) => setReqBody(e.target.value)}
                        placeholder='{"name": "Item"}'
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] font-mono text-[11px]"
                      />
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14] p-2.5 font-mono text-[11px] overflow-auto">
                    {runResp?.responses?.[0] ? (
                      <>
                        <div className="flex justify-between mb-1.5">
                          <span
                            className={
                              runResp.responses[0].status_code < 400
                                ? "text-emerald-500 font-bold"
                                : "text-rose-500 font-bold"
                            }
                          >
                            HTTP {runResp.responses[0].status_code}
                          </span>
                          <span className="text-slate-400">
                            {runResp.responses[0].response_time_ms} ms
                          </span>
                        </div>
                        <pre className="whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                          {runResp.responses[0].error || runResp.responses[0].body}
                        </pre>
                      </>
                    ) : (
                      <div className="text-slate-500">
                        Send a real HTTP request to your running server to inspect its response.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
