import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Database, FolderGit2, Sparkles } from "lucide-react";
import { devlabsService } from "../services/devlabsService";
import type { ProjectSummary, TechCard } from "../types/devlabs";

interface ProjectEntry {
  tech: TechCard;
  project: ProjectSummary;
}

export const FullStackProjectsPage: React.FC = () => {
  const [entries, setEntries] = useState<ProjectEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    devlabsService
      .listTechnologies()
      .then(async (techs) => {
        const all: ProjectEntry[] = [];
        for (const t of techs) {
          if (t.projects > 0) {
            const detail = await devlabsService.getTechnology(t.id);
            for (const pr of Object.values(detail.projects)) {
              all.push({ tech: t, project: pr });
            }
          }
        }
        setEntries(all);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <Link
          to="/labs"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 hover:text-slate-900 dark:hover:text-white mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Labs Hub
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
            <FolderGit2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Full-Stack Project Lab
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Build complete, multi-file backend applications milestone by milestone and pass full end-to-end API evaluation.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {entries.map(({ tech, project }) => {
            const doneMs = project.milestones.filter((m) => m.status === "completed").length;
            const pct = Math.round((doneMs / Math.max(1, project.milestones.length)) * 100);
            return (
              <div
                key={`${tech.id}-${project.id}`}
                className="relative p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] flex flex-col justify-between gap-5"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-0.5 rounded-t-lg"
                  style={{ backgroundColor: tech.accent }}
                />
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span
                        className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-medium"
                        style={{ color: tech.accent }}
                      >
                        {tech.short}
                      </span>
                      <span className="text-slate-500">{project.difficulty}</span>
                      {project.needs_mongo && (
                        <span className="inline-flex items-center gap-1 text-sky-500">
                          <Database className="w-3 h-3" /> MongoDB
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-500">
                      <Sparkles className="w-3.5 h-3.5" /> +{project.xp} Final XP
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {project.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {project.summary}
                  </p>

                  <div className="mt-4 space-y-2">
                    {project.milestones.map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0 text-slate-700 dark:text-slate-300">
                          {m.status === "completed" ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{m.title}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">+{m.xp} XP</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] font-mono text-slate-500 mb-1">
                      <span>
                        {doneMs}/{project.milestones.length} milestones passed
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <Link
                    to={`/labs/workspace/${tech.id}/project/${project.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
                  >
                    {project.status === "completed" ? "Review Project Workspace" : "Launch Project Workspace"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
