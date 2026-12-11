import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileCode2,
  FilePlus2,
  FolderOpen,
  Play,
  RotateCcw,
  Send,
  Terminal,
  XCircle,
} from "lucide-react";
import { studioService } from "../services/studioService";
import type { ProjectDetail, ProjectEvaluationResponse } from "../types/api";
import { useTheme } from "../context/ThemeContext";

function detectMonacoLang(filename: string): string {
  if (filename.endsWith(".css")) return "css";
  if (filename.endsWith(".json")) return "json";
  if (filename.endsWith(".html")) return "html";
  return "javascript";
}

function buildPreviewHtml(files: Record<string, string>): string {
  const css = files["index.css"] || "";
  const componentScripts = Object.entries(files)
    .filter(([name]) => name.startsWith("components/") && (name.endsWith(".jsx") || name.endsWith(".js")))
    .map(([, code]) => code)
    .join("\n\n");
  const appCode = files["App.jsx"] || "";
  const mainCode = files["main.jsx"] || "ReactDOM.createRoot(document.getElementById('root')).render(<App />);";

  const combinedJsx = `${componentScripts}\n\n${appCode}\n\n${mainCode}`
    .replace(/import\s+.*?from\s+['"].*?['"];?\n?/g, "")
    .replace(/export\s+default\s+/g, "");

  return `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <style>${css}</style>
    <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  </head>
  <body>
    <div id="root"></div>
    <script>
      const sendLog = (level, msg) => {
        window.parent.postMessage({ type: 'studio-console', level, msg: String(msg) }, '*');
      };
      const origLog = console.log;
      console.log = (...args) => { sendLog('log', args.join(' ')); origLog.apply(console, args); };
      console.error = (...args) => { sendLog('error', args.join(' ')); };
      window.onerror = (msg, _src, line) => { sendLog('error', msg + ' (line ' + line + ')'); };
    </script>
    <script type="text/babel">
      try {
        ${combinedJsx}
      } catch (err) {
        sendLog('error', err.message || err);
        document.getElementById('root').innerHTML = '<pre style="color:#f43f5e;padding:16px;font-family:monospace;">' + (err.message || err) + '</pre>';
      }
    </script>
  </body>
</html>`;
}

export const ProjectWorkspacePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { theme } = useTheme();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [initialFiles, setInitialFiles] = useState<Record<string, string>>({});
  const [activeFile, setActiveFile] = useState("App.jsx");
  const [loading, setLoading] = useState(true);

  const [leftTab, setLeftTab] = useState<"explorer" | "brief">("explorer");
  const [newFileName, setNewFileName] = useState("");
  const [showNewFile, setShowNewFile] = useState(false);

  const [previewNonce, setPreviewNonce] = useState(0);
  const [consoleLogs, setConsoleLogs] = useState<Array<{ level: string; msg: string }>>([]);
  const [rightBottomTab, setRightBottomTab] = useState<"console" | "scorecard">("console");
  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState<ProjectEvaluationResponse | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    studioService
      .getProject(slug)
      .then((detail) => {
        setProject(detail);
        setFiles(detail.files);
        setInitialFiles(detail.files);
        setActiveFile(detail.files["App.jsx"] ? "App.jsx" : Object.keys(detail.files)[0]);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      if (ev.data?.type === "studio-console") {
        setConsoleLogs((prev) => [...prev.slice(-30), { level: ev.data.level, msg: ev.data.msg }]);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  const previewDoc = useMemo(() => buildPreviewHtml(files), [files, previewNonce]);

  const handleRunPreview = () => {
    setConsoleLogs([{ level: "info", msg: "Rebuilding preview bundle..." }]);
    setPreviewNonce((n) => n + 1);
  };

  const handleReset = () => {
    setFiles(initialFiles);
    setConsoleLogs([{ level: "info", msg: "Workspace files reset to starter template." }]);
    setPreviewNonce((n) => n + 1);
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFileName.trim();
    if (!trimmed || files[trimmed]) return;
    setFiles((prev) => ({ ...prev, [trimmed]: "// New file\n" }));
    setActiveFile(trimmed);
    setNewFileName("");
    setShowNewFile(false);
  };

  const handleSubmit = async () => {
    if (!project) return;
    setSubmitting(true);
    setRightBottomTab("scorecard");
    try {
      const res = await studioService.submitProject(project.slug, files);
      setEvaluation(res);
      if (res.passed) {
        setProject((p) => (p ? { ...p, completed: true, best_score: Math.max(p.best_score, res.percentage) } : p));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex items-center justify-center text-sm text-slate-500">
        Loading Project Studio IDE...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500 mb-3">Project not found.</p>
        <Link to="/studio" className="text-sky-500 hover:underline text-sm">
          Back to Project Studio
        </Link>
      </div>
    );
  }

  const fileList = Object.keys(files).sort();

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0b0e14]">
      {/* Top IDE Bar */}
      <div className="h-11 px-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/studio"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Back to Project Studio"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="text-sm font-semibold truncate">{project.title}</span>
          <span className="hidden sm:inline text-xs font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-500">
            {project.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            onClick={handleRunPreview}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <Play className="w-3.5 h-3.5 text-emerald-500" />
            <span>Run Preview</span>
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? "Evaluating..." : "Submit & Evaluate"}</span>
          </button>
        </div>
      </div>

      {/* Main 3-Column IDE */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left: File Explorer & Brief */}
        <div className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex flex-col">
          <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
            <button
              onClick={() => setLeftTab("explorer")}
              className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 border-b-2 ${
                leftTab === "explorer"
                  ? "border-sky-500 text-sky-500"
                  : "border-transparent text-slate-500"
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Files</span>
            </button>
            <button
              onClick={() => setLeftTab("brief")}
              className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 border-b-2 ${
                leftTab === "brief"
                  ? "border-sky-500 text-sky-500"
                  : "border-transparent text-slate-500"
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Brief</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 text-xs">
            {leftTab === "explorer" ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between px-1 pb-2 text-[11px] font-mono uppercase text-slate-500">
                  <span>Project Files</span>
                  <button
                    onClick={() => setShowNewFile((v) => !v)}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="New File"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {showNewFile && (
                  <form onSubmit={handleCreateFile} className="pb-2">
                    <input
                      type="text"
                      value={newFileName}
                      onChange={(e) => setNewFileName(e.target.value)}
                      placeholder="components/Card.jsx"
                      className="w-full px-2 py-1 text-xs rounded border border-sky-500 bg-slate-50 dark:bg-[#0b0e14] font-mono"
                      autoFocus
                    />
                  </form>
                )}

                {fileList.map((fname) => (
                  <button
                    key={fname}
                    onClick={() => setActiveFile(fname)}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md font-mono text-left truncate ${
                      activeFile === fname
                        ? "bg-sky-500/10 text-sky-500 font-medium"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{fname}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-sm mb-1">Overview</h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                    {project.description}
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-xs uppercase tracking-wider text-slate-500 mb-2">
                    Instructions
                  </h3>
                  <ol className="space-y-1.5 list-decimal pl-4 text-slate-600 dark:text-slate-300">
                    {project.instructions.map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h3 className="font-semibold text-xs uppercase tracking-wider text-slate-500 mb-2">
                    Rubric ({project.requirements.length} checks)
                  </h3>
                  <ul className="space-y-2">
                    {project.requirements.map((r) => (
                      <li
                        key={r.id}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14]"
                      >
                        <div className="font-medium">{r.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{r.description}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Monaco Editor */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-slate-200 dark:border-slate-800">
          <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center gap-2 text-xs font-mono text-slate-500 shrink-0">
            <span>{activeFile}</span>
          </div>
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              path={activeFile}
              language={detectMonacoLang(activeFile)}
              theme={theme === "dark" ? "vs-dark" : "light"}
              value={files[activeFile] ?? ""}
              onChange={(val) =>
                setFiles((prev) => ({ ...prev, [activeFile]: val ?? "" }))
              }
              options={{
                fontSize: 13.5,
                fontFamily: "JetBrains Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                wordWrap: "on",
                padding: { top: 10 },
              }}
            />
          </div>
        </div>

        {/* Right: Live Preview + Console / Scorecard */}
        <div className="w-[42%] min-w-[340px] flex flex-col bg-white dark:bg-[#0f131c]">
          <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs shrink-0">
            <span className="font-medium text-slate-500">Live Preview</span>
            <span className="font-mono text-[11px] text-emerald-500">React 18 · JSX</span>
          </div>

          <div className="flex-1 min-h-[200px] bg-[#0b0e14]">
            <iframe
              key={previewNonce}
              title="Project Live Preview"
              sandbox="allow-scripts"
              srcDoc={previewDoc}
              className="w-full h-full border-0"
            />
          </div>

          {/* Bottom Console & Evaluation Scorecard */}
          <div className="h-56 border-t border-slate-200 dark:border-slate-800 flex flex-col shrink-0">
            <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
              <button
                onClick={() => setRightBottomTab("console")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium ${
                  rightBottomTab === "console"
                    ? "bg-sky-500/10 text-sky-500"
                    : "text-slate-500"
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Console</span>
              </button>
              <button
                onClick={() => setRightBottomTab("scorecard")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium ${
                  rightBottomTab === "scorecard"
                    ? "bg-sky-500/10 text-sky-500"
                    : "text-slate-500"
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Scorecard</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {rightBottomTab === "console" ? (
                consoleLogs.length === 0 ? (
                  <p className="text-slate-500 font-mono">
                    Preview console ready. Click &quot;Run Preview&quot; or edit code to inspect logs.
                  </p>
                ) : (
                  <div className="space-y-1 font-mono">
                    {consoleLogs.map((l, i) => (
                      <div
                        key={i}
                        className={
                          l.level === "error"
                            ? "text-rose-400"
                            : l.level === "info"
                            ? "text-sky-400"
                            : "text-slate-300"
                        }
                      >
                        [{l.level}] {l.msg}
                      </div>
                    ))}
                  </div>
                )
              ) : !evaluation ? (
                <p className="text-slate-500">
                  Click &quot;Submit &amp; Evaluate&quot; to score your project against all rubric requirements.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-bold text-sm ${
                        evaluation.passed ? "text-emerald-500" : "text-amber-500"
                      }`}
                    >
                      Score: {evaluation.score}/{evaluation.max_score} ({evaluation.percentage}%)
                    </span>
                    {evaluation.xp_awarded > 0 && (
                      <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 font-mono">
                        +{evaluation.xp_awarded} XP
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {evaluation.completed_requirements.map((r) => (
                      <div
                        key={r.requirement_id}
                        className="flex items-start gap-2 text-emerald-500"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>
                          <strong>{r.title}</strong> ({r.category})
                        </span>
                      </div>
                    ))}
                    {evaluation.missing_requirements.map((r) => (
                      <div
                        key={r.requirement_id}
                        className="flex items-start gap-2 text-rose-400"
                      >
                        <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>
                          <strong>{r.title}:</strong> {r.feedback}
                        </span>
                      </div>
                    ))}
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
