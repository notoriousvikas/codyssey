import React, { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { CheckCircle2, Database, Play, Send } from "lucide-react";
import { labsService } from "../services/labsService";
import type {
  DatabaseQueryResponse,
  LabDetail,
  LabListItem,
  LabSubmitResponse,
} from "../types/api";
import { useTheme } from "../context/ThemeContext";

export const DatabaseLabsPage: React.FC = () => {
  const { theme } = useTheme();
  const [labs, setLabs] = useState<LabListItem[]>([]);
  const [activeLab, setActiveLab] = useState<LabDetail | null>(null);
  const [engine, setEngine] = useState<"sql" | "mongodb" | "redis">("sql");
  const [query, setQuery] = useState("");
  const [queryRes, setQueryRes] = useState<DatabaseQueryResponse | null>(null);
  const [submitRes, setSubmitRes] = useState<LabSubmitResponse | null>(null);

  const selectLab = async (slug: string) => {
    const detail = await labsService.getLab(slug);
    setActiveLab(detail);
    setQuery(detail.starter_code);
    if (detail.slug.includes("mongo")) setEngine("mongodb");
    else if (detail.slug.includes("redis")) setEngine("redis");
    else setEngine("sql");
    setQueryRes(null);
    setSubmitRes(null);
  };

  useEffect(() => {
    labsService.listLabs("database").then((items) => {
      setLabs(items);
      if (items.length > 0) selectLab(items[0].slug);
    });
  }, []);

  const handleRunQuery = async () => {
    const res = await labsService.runDatabaseQuery(engine, query);
    setQueryRes(res);
  };

  const handleSubmit = async () => {
    if (!activeLab) return;
    const res = await labsService.submitLab(activeLab.slug, query);
    setSubmitRes(res);
    if (res.passed) {
      setLabs((prev) => prev.map((l) => (l.id === activeLab.id ? { ...l, completed: true } : l)));
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-pink-500 mr-2">
            <Database className="w-4 h-4" /> Database Labs
          </span>
          {labs.map((l) => (
            <button
              key={l.id}
              onClick={() => selectLab(l.slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 ${
                activeLab?.id === l.id
                  ? "bg-pink-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {l.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{l.subcategory}: {l.title}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleRunQuery}
            className="px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1"
          >
            <Play className="w-3.5 h-3.5 text-emerald-500" /> Execute Query
          </button>
          {activeLab && (
            <button
              onClick={handleSubmit}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-pink-600 hover:bg-pink-500 text-white inline-flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" /> Submit
            </button>
          )}
        </div>
      </div>

      {activeLab && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-500">{activeLab.concept_intro}</span>
            {submitRes && (
              <span className="font-mono text-emerald-500">
                Score: {submitRes.score}/{submitRes.max_score} {submitRes.xp_awarded > 0 && `(+${submitRes.xp_awarded} XP)`}
              </span>
            )}
          </div>

          <div className="h-56 border-b border-slate-200 dark:border-slate-800">
            <Editor
              height="100%"
              language={activeLab.language}
              theme={theme === "dark" ? "vs-dark" : "light"}
              value={query}
              onChange={(v) => setQuery(v ?? "")}
              options={{ fontSize: 14, fontFamily: "JetBrains Mono, monospace", minimap: { enabled: false }, automaticLayout: true }}
            />
          </div>

          <div className="flex-1 overflow-auto p-4 bg-slate-50 dark:bg-[#0b0e14] text-xs">
            {!queryRes ? (
              <p className="text-slate-500 font-mono">Click &quot;Execute Query&quot; to run against the isolated {engine.toUpperCase()} lab database.</p>
            ) : !queryRes.success ? (
              <pre className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 font-mono">
                {queryRes.error}
              </pre>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between font-mono text-slate-500">
                  <span>{queryRes.rows.length} row(s) returned</span>
                  <span>{queryRes.execution_time_ms} ms</span>
                </div>
                {queryRes.columns.length > 0 && queryRes.rows.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-[#121722]">
                    <table className="w-full text-left border-collapse font-mono">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          {queryRes.columns.map((col) => (
                            <th key={col} className="py-2.5 px-3">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {queryRes.rows.map((row, idx) => (
                          <tr key={idx}>
                            {queryRes.columns.map((col) => (
                              <td key={col} className="py-2 px-3">{String(row[col] ?? "")}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
