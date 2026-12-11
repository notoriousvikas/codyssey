import React, { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import { CheckCircle2, Layout, Lightbulb, Play, RotateCcw, Send } from "lucide-react";
import { labsService } from "../services/labsService";
import type { LabDetail, LabListItem, LabSubmitResponse } from "../types/api";
import { useTheme } from "../context/ThemeContext";

function buildFrontendPreview(code: string, subcategory: string): string {
  if (subcategory === "React") {
    const cleaned = code.replace(/import\s+.*?from\s+['"].*?['"];?\n?/g, "").replace(/export\s+default\s+/g, "");
    return `<!doctype html><html><head><meta charset="UTF-8"/><script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script><script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script><script src="https://unpkg.com/@babel/standalone/babel.min.js"></script></head><body style="margin:0"><div id="root"></div><script type="text/babel">${cleaned}\nReactDOM.createRoot(document.getElementById('root')).render(<App />);</script></body></html>`;
  }
  return `<!doctype html><html><head><meta charset="UTF-8"/></head><body style="margin:0;padding:12px;background:#0b0e14;color:#e2e8f0;font-family:sans-serif">${code}</body></html>`;
}

export const FrontendLabsPage: React.FC = () => {
  const { theme } = useTheme();
  const [labs, setLabs] = useState<LabListItem[]>([]);
  const [activeLab, setActiveLab] = useState<LabDetail | null>(null);
  const [code, setCode] = useState("");
  const [previewNonce, setPreviewNonce] = useState(0);
  const [result, setResult] = useState<LabSubmitResponse | null>(null);
  const [showHint, setShowHint] = useState(false);

  const selectLab = async (slug: string) => {
    const detail = await labsService.getLab(slug);
    setActiveLab(detail);
    setCode(detail.starter_code);
    setResult(null);
    setShowHint(false);
  };

  useEffect(() => {
    labsService.listLabs("frontend").then((items) => {
      setLabs(items);
      if (items.length > 0) selectLab(items[0].slug);
    });
  }, []);

  const previewHtml = useMemo(
    () => (activeLab ? buildFrontendPreview(code, activeLab.subcategory) : ""),
    [code, activeLab, previewNonce]
  );

  const handleSubmit = async () => {
    if (!activeLab) return;
    const res = await labsService.submitLab(activeLab.slug, code);
    setResult(res);
    if (res.passed) {
      setLabs((prev) => prev.map((l) => (l.id === activeLab.id ? { ...l, completed: true } : l)));
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden">
      {/* Top Lab Selector Bar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-emerald-500 mr-2">
            <Layout className="w-4 h-4" /> Frontend Labs
          </span>
          {labs.map((l) => (
            <button
              key={l.id}
              onClick={() => selectLab(l.slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 ${
                activeLab?.id === l.id
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {l.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{l.subcategory}: {l.title}</span>
            </button>
          ))}
        </div>
        {activeLab && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCode(activeLab.starter_code)}
              className="px-2.5 py-1.5 rounded-md text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              onClick={() => setPreviewNonce((n) => n + 1)}
              className="px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1"
            >
              <Play className="w-3.5 h-3.5 text-emerald-500" /> Run
            </button>
            <button
              onClick={handleSubmit}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" /> Verify & Submit
            </button>
          </div>
        )}
      </div>

      {activeLab && (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Instructions */}
          <div className="w-80 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] p-4 overflow-y-auto space-y-4 text-xs">
            <div>
              <span className="font-mono text-emerald-500">{activeLab.subcategory} · +{activeLab.xp_reward} XP</span>
              <h2 className="text-base font-bold mt-1">{activeLab.title}</h2>
              <p className="text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{activeLab.concept_intro}</p>
            </div>
            <div>
              <h3 className="font-semibold uppercase text-[11px] text-slate-500 mb-1.5">Instructions</h3>
              <ol className="list-decimal pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {activeLab.instructions.map((ins, i) => <li key={i}>{ins}</li>)}
              </ol>
            </div>
            <div>
              <h3 className="font-semibold uppercase text-[11px] text-slate-500 mb-1.5">Checklist</h3>
              <ul className="space-y-1.5">
                {activeLab.tasks.map((t) => (
                  <li key={t.id} className="p-2 rounded border border-slate-200 dark:border-slate-800">
                    {t.title}
                  </li>
                ))}
              </ul>
            </div>
            {activeLab.hints.length > 0 && (
              <button
                onClick={() => setShowHint((h) => !h)}
                className="text-amber-500 inline-flex items-center gap-1 font-medium"
              >
                <Lightbulb className="w-3.5 h-3.5" /> {showHint ? activeLab.hints[0] : "Show Hint"}
              </button>
            )}
            {result && (
              <div className={`p-3 rounded-lg border ${result.passed ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "border-amber-500/30 bg-amber-500/10 text-amber-400"}`}>
                <div className="font-bold">Score: {result.score}/{result.max_score} {result.xp_awarded > 0 && `(+${result.xp_awarded} XP)`}</div>
                {result.missing_tasks.length > 0 && (
                  <div className="mt-1">Missing: {result.missing_tasks.join(", ")}</div>
                )}
              </div>
            )}
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 min-w-0 border-r border-slate-200 dark:border-slate-800">
            <Editor
              height="100%"
              language={activeLab.language}
              theme={theme === "dark" ? "vs-dark" : "light"}
              value={code}
              onChange={(v) => setCode(v ?? "")}
              options={{ fontSize: 13.5, fontFamily: "JetBrains Mono, monospace", minimap: { enabled: false }, automaticLayout: true }}
            />
          </div>

          {/* Live Preview */}
          <div className="w-[38%] min-w-[300px] bg-[#0b0e14] flex flex-col">
            <div className="h-8 px-3 border-b border-slate-800 flex items-center text-[11px] font-mono text-slate-400">
              Live Browser Preview
            </div>
            <iframe key={previewNonce} title="Frontend Preview" sandbox="allow-scripts" srcDoc={previewHtml} className="w-full flex-1 border-0" />
          </div>
        </div>
      )}
    </div>
  );
};
