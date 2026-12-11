import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderGit2,
  Search,
  Sparkles,
} from "lucide-react";
import { studioService } from "../services/studioService";
import type { ProjectDifficulty, ProjectListItem } from "../types/api";

const DIFFICULTIES: Array<"" | ProjectDifficulty> = [
  "",
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
];

const DIFFICULTY_STYLES: Record<ProjectDifficulty, string> = {
  Beginner: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  Intermediate: "text-sky-500 bg-sky-500/10 border-sky-500/20",
  Advanced: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  Expert: "text-rose-500 bg-rose-500/10 border-rose-500/20",
};

export const ProjectStudioPage: React.FC = () => {
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState<"" | ProjectDifficulty>("");
  const [search, setSearch] = useState("");

  const fetchProjects = () => {
    setLoading(true);
    studioService
      .listProjects({ difficulty: difficulty || undefined, search: search || undefined })
      .then(setProjects)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProjects();
  }, [difficulty]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProjects();
  };

  const completedCount = projects.filter((p) => p.completed).length;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-500 text-xs font-mono uppercase tracking-wider mb-1">
            <FolderGit2 className="w-4 h-4" />
            <span>Project Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Real-World React Projects</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Build complete applications in a multi-file browser IDE with live preview and rubric scoring.
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] text-xs">
          <Sparkles className="w-4 h-4 text-sky-500" />
          <span>
            <strong className="font-mono">{completedCount}</strong> / {projects.length} completed
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {DIFFICULTIES.map((d) => (
            <button
              key={d || "all"}
              onClick={() => setDifficulty(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                difficulty === d
                  ? "bg-sky-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {d || "All Levels"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or tags..."
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] focus:outline-none focus:border-sky-500"
          />
        </form>
      </div>

      {/* Project Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-52 rounded-xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500 border border-slate-200 dark:border-slate-800 rounded-xl">
          No projects match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((proj) => (
            <Link
              key={proj.id}
              to={`/studio/${proj.slug}`}
              className="group p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] hover:border-sky-500/50 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
                      DIFFICULTY_STYLES[proj.difficulty]
                    }`}
                  >
                    {proj.difficulty}
                  </span>
                  {proj.completed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {proj.best_score}%
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-sky-500">+{proj.xp_reward} XP</span>
                  )}
                </div>

                <h2 className="text-base font-semibold group-hover:text-sky-500 transition-colors">
                  {proj.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {proj.tagline}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {proj.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock className="w-3.5 h-3.5" /> ~{proj.estimated_hours}h
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-sky-500">
                  Open IDE <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
