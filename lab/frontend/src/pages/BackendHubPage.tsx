import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Code2, FolderGit2, Server } from "lucide-react";
import { devlabsService } from "../services/devlabsService";
import type { TechCard } from "../types/devlabs";

export const BackendHubPage: React.FC = () => {
  const [techs, setTechs] = useState<TechCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    devlabsService
      .listTechnologies("backend")
      .then(setTechs)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <Link
          to="/labs"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 hover:text-slate-900 dark:hover:text-white mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Labs Hub
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Backend Development Lab
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Choose a backend stack to open its dedicated learning roadmap, coding exercises, and multi-file projects.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="h-64 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {techs.map((tech) => (
            <Link
              key={tech.id}
              to={`/labs/tech/${tech.id}`}
              className="group relative flex flex-col justify-between p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
            >
              <div
                className="absolute top-0 left-0 right-0 h-1 rounded-t-lg"
                style={{ backgroundColor: tech.accent }}
              />
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800"
                    style={{ color: tech.accent }}
                  >
                    {tech.runtime} runtime
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 group-hover:text-slate-900 dark:group-hover:text-white transition-all" />
                </div>

                <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  {tech.label}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  {tech.description}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-5">
                  {tech.stack.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 text-[11px] font-mono text-slate-600 dark:text-slate-300"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs font-mono text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" style={{ color: tech.accent }} />
                  <span>{tech.modules} modules</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" style={{ color: tech.accent }} />
                  <span>{tech.exercises} exercises</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FolderGit2 className="w-3.5 h-3.5" style={{ color: tech.accent }} />
                  <span>{tech.projects} projects</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
