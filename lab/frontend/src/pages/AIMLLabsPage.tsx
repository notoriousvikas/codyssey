import React, { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { BrainCircuit, Play, Send } from "lucide-react";
import { labsService } from "../services/labsService";
import type { LabDetail, LabSubmitResponse, RunCodeResponse } from "../types/api";
import { useTheme } from "../context/ThemeContext";

export const AIMLLabsPage: React.FC = () => {
  const { theme } = useTheme();
  const [lab, setLab] = useState<LabDetail | null>(null);
  const [cellCode, setCellCode] = useState("");
  const [output, setOutput] = useState<RunCodeResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [submitRes, setSubmitRes] = useState<LabSubmitResponse | null>(null);

  useEffect(() => {
    labsService.listLabs("aiml").then((items) => {
      if (items.length > 0) {
        labsService.getLab(items[0].slug).then((detail) => {
          setLab(detail);
          setCellCode(detail.starter_code);
        });
      }
    });
  }, []);

  const handleRunCell = async () => {
    setRunning(true);
    try {
      const res = await labsService.runPlayground("python", cellCode);
      setOutput(res);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!lab) return;
    const res = await labsService.submitLab(lab.slug, cellCode);
    setSubmitRes(res);
  };

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-teal-500 text-xs font-mono uppercase tracking-wider mb-1">
            <BrainCircuit className="w-4 h-4" />
            <span>AI/ML Notebook Lab</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{lab?.title || "Model Training Lab"}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{lab?.concept_intro}</p>
        </div>

        {lab && (
          <button
            onClick={handleSubmit}
            className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> Submit Lab
          </button>
        )}
      </div>

      {/* Dataset Preview Cell */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-2 text-xs">
        <div className="font-mono text-slate-500">In [1]: Dataset Preview (Linear Training Pairs)</div>
        <div className="grid grid-cols-5 gap-2 font-mono text-center">
          {[
            { x: 1, y: 3 },
            { x: 2, y: 5 },
            { x: 3, y: 7 },
            { x: 4, y: 9 },
            { x: 5, y: 11 },
          ].map((pt) => (
            <div key={pt.x} className="p-2 rounded bg-slate-50 dark:bg-[#0b0e14] border border-slate-200 dark:border-slate-800">
              x={pt.x}, y={pt.y}
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Python Code Cell */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="font-mono text-teal-500">In [2]: Python 3 (Sandbox Kernel)</span>
          <button
            onClick={handleRunCell}
            disabled={running}
            className="px-3 py-1 rounded-md bg-teal-600 hover:bg-teal-500 text-white font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" /> {running ? "Running..." : "Run Cell"}
          </button>
        </div>

        <div className="h-64">
          <Editor
            height="100%"
            language="python"
            theme={theme === "dark" ? "vs-dark" : "light"}
            value={cellCode}
            onChange={(v) => setCellCode(v ?? "")}
            options={{ fontSize: 13.5, fontFamily: "JetBrains Mono, monospace", minimap: { enabled: false }, automaticLayout: true }}
          />
        </div>

        {output && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14] font-mono text-xs space-y-1">
            <div className="text-slate-500">Out [2] · {output.execution_time_ms} ms</div>
            <pre className="text-emerald-500 whitespace-pre-wrap">{output.stdout || output.stderr}</pre>
          </div>
        )}
      </div>

      {submitRes && (
        <div className="p-4 rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400 text-xs font-mono">
          Lab Verified: {submitRes.score}/{submitRes.max_score} {submitRes.xp_awarded > 0 && `(+${submitRes.xp_awarded} XP)`}
        </div>
      )}
    </div>
  );
};
