import React, { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { CheckCircle2, Send, Server, Zap } from "lucide-react";
import { labsService } from "../services/labsService";
import type {
  BackendApiTestResponse,
  LabDetail,
  LabListItem,
  LabSubmitResponse,
} from "../types/api";
import { useTheme } from "../context/ThemeContext";

export const BackendLabsPage: React.FC = () => {
  const { theme } = useTheme();
  const [labs, setLabs] = useState<LabListItem[]>([]);
  const [activeLab, setActiveLab] = useState<LabDetail | null>(null);
  const [code, setCode] = useState("");
  const [submitRes, setSubmitRes] = useState<LabSubmitResponse | null>(null);

  // Postman-style API tester state
  const [method, setMethod] = useState<"GET" | "POST" | "PUT" | "DELETE">("GET");
  const [url, setUrl] = useState("/items");
  const [headersText, setHeadersText] = useState('{\n  "Authorization": "Bearer demo.jwt.token"\n}');
  const [bodyText, setBodyText] = useState('{\n  "name": "Mechanical Keyboard",\n  "price": 129.99\n}');
  const [apiResp, setApiResp] = useState<BackendApiTestResponse | null>(null);

  const selectLab = async (slug: string) => {
    const detail = await labsService.getLab(slug);
    setActiveLab(detail);
    setCode(detail.starter_code);
    setUrl(slug.includes("jwt") ? "/protected" : "/items");
    setSubmitRes(null);
    setApiResp(null);
  };

  useEffect(() => {
    labsService.listLabs("backend").then((items) => {
      setLabs(items);
      if (items.length > 0) selectLab(items[0].slug);
    });
  }, []);

  const handleSendRequest = async () => {
    let parsedHeaders: Record<string, string> = {};
    try {
      parsedHeaders = JSON.parse(headersText || "{}");
    } catch {
      parsedHeaders = {};
    }
    const res = await labsService.testBackendRequest({
      code,
      method,
      url,
      headers: parsedHeaders,
      body: method === "POST" || method === "PUT" ? bodyText : undefined,
    });
    setApiResp(res);
  };

  const handleSubmit = async () => {
    if (!activeLab) return;
    const res = await labsService.submitLab(activeLab.slug, code);
    setSubmitRes(res);
    if (res.passed) {
      setLabs((prev) => prev.map((l) => (l.id === activeLab.id ? { ...l, completed: true } : l)));
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-amber-500 mr-2">
            <Server className="w-4 h-4" /> Backend Labs
          </span>
          {labs.map((l) => (
            <button
              key={l.id}
              onClick={() => selectLab(l.slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 ${
                activeLab?.id === l.id
                  ? "bg-amber-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {l.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span className="opacity-75 font-mono text-[10px]">
                {l.subcategory.includes("Express") ? "JS/Express" : "Py/FastAPI"}
              </span>
              <span>· {l.title}</span>
            </button>
          ))}
        </div>
        {activeLab && (
          <button
            onClick={handleSubmit}
            className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1 shrink-0"
          >
            <Send className="w-3.5 h-3.5" /> Verify & Submit
          </button>
        )}
      </div>

      {activeLab && (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Editor */}
          <div className="flex-1 flex flex-col min-w-0 border-r border-slate-200 dark:border-slate-800">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] text-xs flex items-center justify-between">
              <span className="text-slate-500">{activeLab.concept_intro}</span>
              {submitRes && (
                <span className="font-mono text-emerald-500">
                  Score: {submitRes.score}/{submitRes.max_score} {submitRes.xp_awarded > 0 && `(+${submitRes.xp_awarded} XP)`}
                </span>
              )}
            </div>
            <div className="flex-1 min-h-0">
              <Editor
                height="100%"
                language={activeLab.language}
                theme={theme === "dark" ? "vs-dark" : "light"}
                value={code}
                onChange={(v) => setCode(v ?? "")}
                options={{ fontSize: 13.5, fontFamily: "JetBrains Mono, monospace", minimap: { enabled: false }, automaticLayout: true }}
              />
            </div>
          </div>

          {/* Postman-style API Tester */}
          <div className="w-[44%] min-w-[340px] bg-white dark:bg-[#0f131c] flex flex-col p-4 gap-4 overflow-y-auto text-xs">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Integrated API Request Tester</span>
            </div>

            <div className="flex gap-2">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as any)}
                className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] font-mono font-semibold"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] font-mono"
              />
              <button
                onClick={handleSendRequest}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              >
                Send
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="text-slate-500 font-medium block mb-1">Headers (JSON)</label>
                <textarea
                  rows={3}
                  value={headersText}
                  onChange={(e) => setHeadersText(e.target.value)}
                  className="w-full p-2.5 rounded-lg font-mono border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
                />
              </div>
              {(method === "POST" || method === "PUT") && (
                <div>
                  <label className="text-slate-500 font-medium block mb-1">Request Body (JSON)</label>
                  <textarea
                    rows={4}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    className="w-full p-2.5 rounded-lg font-mono border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
                  />
                </div>
              )}
            </div>

            {apiResp && (
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between font-mono">
                  <span className={apiResp.status_code < 400 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                    Status: {apiResp.status_code}
                  </span>
                  <span className="text-slate-500">{apiResp.response_time_ms} ms</span>
                </div>
                <pre className="p-3 rounded-lg bg-slate-50 dark:bg-[#0b0e14] border border-slate-200 dark:border-slate-800 font-mono overflow-x-auto">
                  {apiResp.body}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
