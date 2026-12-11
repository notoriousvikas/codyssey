import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  Database,
  FolderGit2,
  Sparkles,
} from "lucide-react";
import { devlabsService } from "../services/devlabsService";
import type { RoadmapModule, TechDetail } from "../types/devlabs";

interface Props {
  forcedTechId?: string;
}

export const TechWorkspaceHubPage: React.FC<Props> = ({ forcedTechId }) => {
  const params = useParams<{ techId: string }>();
  const techId = forcedTechId || params.techId || "node-express";

  const [detail, setDetail] = useState<TechDetail | null>(null);
  const [selectedMod, setSelectedMod] = useState<RoadmapModule | null>(null);
  const [activeTab, setActiveTab] = useState<"roadmap" | "exercises" | "projects">("roadmap");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    devlabsService
      .getTechnology(techId)
      .then((res) => {
        setDetail(res);
        setSelectedMod(res.roadmap[0] || null);
      })
      .catch((e) => setError(e.message || "Failed to load technology workspace"))
      .finally(() => setLoading(false));
  }, [techId]);

  const handleSelectModule = (m: RoadmapModule) => {
    setSelectedMod(m);
    if (!m.visited) {
      devlabsService.visitLesson(techId, m.id).catch(() => {});
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              roadmap: prev.roadmap.map((x) => (x.id === m.id ? { ...x, visited: true } : x)),
            }
          : prev
      );
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="h-10 w-72 bg-slate-200 dark:bg-slate-800 rounded animate-pulse mb-6" />
        <div className="h-96 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] animate-pulse" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-4 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm">
          {error || "Technology not found."}
        </div>
      </div>
    );
  }

  const exercisesList = Object.values(detail.exercises);
  const projectsList = Object.values(detail.projects);
  const completedEx = exercisesList.filter((e) => e.status === "completed").length;
  const backLink = detail.tech.category === "backend" ? "/labs/backend" : "/labs";
  const backLabel = detail.tech.category === "backend" ? "Backend Technologies" : "Labs Hub";

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <Link
          to={backLink}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 hover:text-slate-900 dark:hover:text-white mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to {backLabel}
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: detail.tech.accent }}
              />
              <span className="text-xs font-mono uppercase tracking-wider text-slate-500">
                {detail.tech.category} track · {detail.tech.runtime} runtime
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {detail.tech.label}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
              {detail.tech.tagline}
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
              <span className="text-slate-500">Exercises: </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {completedEx}/{exercisesList.length}
              </span>
            </div>
            {projectsList.length > 0 && (
              <div className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
                <span className="text-slate-500">Projects: </span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {projectsList.filter((p) => p.status === "completed").length}/{projectsList.length}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex items-center gap-1 mt-5">
          {[
            { id: "roadmap" as const, label: `Learning Roadmap (${detail.roadmap.length})`, icon: BookOpen },
            { id: "exercises" as const, label: `Practical Exercises (${exercisesList.length})`, icon: Code2 },
            ...(projectsList.length > 0
              ? [{ id: "projects" as const, label: `Full Projects (${projectsList.length})`, icon: FolderGit2 }]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Interactive Learning Roadmap + Lesson Reader */}
      {activeTab === "roadmap" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Ordered roadmap rail */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[680px] overflow-y-auto">
            {detail.roadmap.map((m, idx) => {
              const isSelected = selectedMod?.id === m.id;
              const allDone = m.total > 0 && m.done === m.total;
              return (
                <button
                  key={m.id}
                  onClick={() => handleSelectModule(m)}
                  className={`w-full text-left p-4 transition-colors flex items-start gap-3 ${
                    isSelected
                      ? "bg-slate-100/90 dark:bg-slate-800/70"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/30"
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {allDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <span className="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-700 text-[10px] font-mono flex items-center justify-center text-slate-500">
                        {idx + 1}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {m.title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0">
                        {m.minutes}m
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {m.summary}
                    </p>
                    {m.total > 0 && (
                      <div className="mt-1.5 text-[11px] font-mono text-slate-500">
                        {m.done}/{m.total} exercise{m.total > 1 ? "s" : ""} completed
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected module lesson + linked exercises/projects */}
          <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 space-y-6">
            {selectedMod && (
              <>
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-2">
                    <Clock className="w-3.5 h-3.5" />
                    <span>~{selectedMod.minutes} min</span>
                    <span>·</span>
                    <span>{selectedMod.skills.join(" / ")}</span>
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                    {selectedMod.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {selectedMod.summary}
                  </p>
                </div>

                {/* Lesson Markdown Body */}
                <div className="p-4 rounded-md bg-slate-50 dark:bg-[#0b0f18] border border-slate-200 dark:border-slate-800/90 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
                  {selectedMod.lesson}
                </div>

                {/* Linked Practical Exercises */}
                {selectedMod.exercise_ids.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Hands-On Exercises for This Module
                    </h3>
                    {selectedMod.exercise_ids.map((eid) => {
                      const ex = detail.exercises[eid];
                      if (!ex) return null;
                      return (
                        <Link
                          key={eid}
                          to={`/labs/workspace/${techId}/exercise/${eid}`}
                          className="flex items-center justify-between p-3.5 rounded-md border border-slate-200 dark:border-slate-800 hover:border-indigo-500/60 bg-slate-50/50 dark:bg-[#0d121d] transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {ex.status === "completed" ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                {ex.title}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 flex items-center gap-2 mt-0.5">
                                <span>{ex.difficulty}</span>
                                <span>·</span>
                                <span>+{ex.xp} XP</span>
                                {ex.needs_mongo && (
                                  <>
                                    <span>·</span>
                                    <span className="inline-flex items-center gap-1 text-sky-500">
                                      <Database className="w-3 h-3" /> MongoDB
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 shrink-0">
                            Open Lab <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {/* Linked Full Projects */}
                {selectedMod.project_ids.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Guided Backend Projects
                    </h3>
                    {selectedMod.project_ids.map((pid) => {
                      const pr = detail.projects[pid];
                      if (!pr) return null;
                      return (
                        <Link
                          key={pid}
                          to={`/labs/workspace/${techId}/project/${pid}`}
                          className="flex items-center justify-between p-3.5 rounded-md border border-rose-500/30 bg-rose-500/5 hover:border-rose-500/60 transition-colors"
                        >
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {pr.title}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {pr.milestones.length} milestones · +{pr.xp} final XP
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 shrink-0">
                            Build Project <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: All Practical Exercises */}
      {activeTab === "exercises" && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0d121d]">
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Exercise</th>
                <th className="py-3 px-4">Difficulty</th>
                <th className="py-3 px-4">XP</th>
                <th className="py-3 px-4">Attempts</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {exercisesList.map((ex) => (
                <tr key={ex.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="py-3.5 px-4">
                    {ex.status === "completed" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400" />
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900 dark:text-white">{ex.title}</div>
                    <div className="text-xs text-slate-500 font-mono">
                      module: {ex.module} {ex.needs_mongo ? "· MongoDB" : ""}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {ex.difficulty}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-amber-500">+{ex.xp} XP</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-500">{ex.attempts}</td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      to={`/labs/workspace/${techId}/exercise/${ex.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                    >
                      Open Workspace <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Full Projects */}
      {activeTab === "projects" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {projectsList.map((pr) => {
            const doneMs = pr.milestones.filter((m) => m.status === "completed").length;
            return (
              <div
                key={pr.id}
                className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono text-rose-500 uppercase tracking-wider">
                      {pr.difficulty} · {pr.milestones.length} Milestones
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-500">
                      <Sparkles className="w-3.5 h-3.5" /> +{pr.xp} Final XP
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{pr.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {pr.summary}
                  </p>
                  <div className="mt-4 space-y-1.5">
                    {pr.milestones.map((m) => (
                      <div key={m.id} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                        {m.status === "completed" ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{m.title}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500">
                    {doneMs}/{pr.milestones.length} milestones complete
                  </span>
                  <Link
                    to={`/labs/workspace/${techId}/project/${pr.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                  >
                    Open Project Workspace <ArrowRight className="w-3.5 h-3.5" />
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
