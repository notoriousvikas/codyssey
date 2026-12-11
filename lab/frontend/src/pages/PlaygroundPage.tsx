import React, { useState } from "react";
import Editor from "@monaco-editor/react";
import { Play, Terminal } from "lucide-react";
import { labsService } from "../services/labsService";
import type { RunCodeResponse, SupportedLanguage } from "../types/api";
import { useTheme } from "../context/ThemeContext";

const DEFAULT_SNIPPETS: Record<SupportedLanguage, string> = {
  python: "name = input().strip() or 'Codyssey'\nprint(f'Hello from {name} Sandbox!')\n",
  javascript: "const fs = require('fs');\nconst name = fs.readFileSync(0, 'utf-8').trim() || 'Codyssey';\nconsole.log(`Hello from ${name} Sandbox!`);\n",
  cpp: "#include <iostream>\nusing namespace std;\nint main() {\n    cout << \"Hello from C++ Sandbox!\\n\";\n    return 0;\n}\n",
  java: "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello from Java Sandbox!\");\n    }\n}\n",
};

export const PlaygroundPage: React.FC = () => {
  const { theme } = useTheme();
  const [language, setLanguage] = useState<SupportedLanguage>("python");
  const [code, setCode] = useState(DEFAULT_SNIPPETS.python);
  const [stdin, setStdin] = useState("Aarav");
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<RunCodeResponse | null>(null);

  const handleLangChange = (lang: SupportedLanguage) => {
    setLanguage(lang);
    setCode(DEFAULT_SNIPPETS[lang]);
    setRes(null);
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const out = await labsService.runPlayground(language, code, stdin);
      setRes(out);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-slate-400">
            <Terminal className="w-4 h-4" /> Playground
          </span>
          <select
            value={language}
            onChange={(e) => handleLangChange(e.target.value as SupportedLanguage)}
            className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
          >
            <option value="python">Python 3</option>
            <option value="javascript">JavaScript (Node)</option>
            <option value="cpp">C++17</option>
            <option value="java">Java 17</option>
          </select>
        </div>

        <button
          onClick={handleRun}
          disabled={running}
          className="px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" /> {running ? "Running..." : "Run Code"}
        </button>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 border-r border-slate-200 dark:border-slate-800">
          <Editor
            height="100%"
            language={language}
            theme={theme === "dark" ? "vs-dark" : "light"}
            value={code}
            onChange={(v) => setCode(v ?? "")}
            options={{ fontSize: 14, fontFamily: "JetBrains Mono, monospace", minimap: { enabled: false }, automaticLayout: true }}
          />
        </div>

        <div className="w-[38%] min-w-[300px] p-4 bg-white dark:bg-[#0f131c] flex flex-col gap-4 text-xs">
          <div>
            <label className="text-slate-500 font-medium block mb-1">Standard Input (stdin)</label>
            <textarea
              rows={4}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              className="w-full p-2.5 rounded-lg font-mono border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
            />
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span>Output</span>
              {res && <span className="font-mono">{res.execution_time_ms} ms</span>}
            </div>
            <pre className="flex-1 p-3 rounded-lg bg-slate-50 dark:bg-[#0b0e14] border border-slate-200 dark:border-slate-800 font-mono overflow-auto whitespace-pre-wrap">
              {res
                ? res.compile_error || res.stderr || res.stdout || "(no output)"
                : "Run your code to see sandbox output."}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
