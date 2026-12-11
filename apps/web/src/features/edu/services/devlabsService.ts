import { apiRequest } from "../apiClient";
import type {
  DatabaseOverview,
  DevLabDashboard,
  MongoChallengeSubmitResult,
  MongoQueryResult,
  RunWorkspaceResponse,
  TechCard,
  TechDetail,
  TestWorkspaceResponse,
  WorkspaceDetail,
} from "../types/devlabs";

export const devlabsService = {
  getDashboard: () => apiRequest<DevLabDashboard>("/devlabs/dashboard"),

  listTechnologies: (category?: string) =>
    apiRequest<TechCard[]>(
      `/devlabs/technologies${category ? `?category=${encodeURIComponent(category)}` : ""}`
    ),

  getTechnology: (techId: string) =>
    apiRequest<TechDetail>(`/devlabs/technologies/${encodeURIComponent(techId)}`),

  visitLesson: (techId: string, moduleId: string) =>
    apiRequest<{ ok: boolean }>(
      `/devlabs/technologies/${encodeURIComponent(techId)}/lessons/${encodeURIComponent(moduleId)}/visit`,
      { method: "POST" }
    ),

  getWorkspace: (techId: string, kind: "exercise" | "project", itemId: string) =>
    apiRequest<WorkspaceDetail>(
      `/devlabs/workspace/${encodeURIComponent(techId)}/${kind}/${encodeURIComponent(itemId)}`
    ),

  saveWorkspace: (techId: string, kind: "exercise" | "project", itemId: string, files: Record<string, string>) =>
    apiRequest<{ saved: boolean }>(
      `/devlabs/workspace/${encodeURIComponent(techId)}/${kind}/${encodeURIComponent(itemId)}`,
      { method: "PUT", body: JSON.stringify({ files }) }
    ),

  resetWorkspace: (techId: string, kind: "exercise" | "project", itemId: string) =>
    apiRequest<{ files: Record<string, string> }>(
      `/devlabs/workspace/${encodeURIComponent(techId)}/${kind}/${encodeURIComponent(itemId)}/reset`,
      { method: "POST" }
    ),

  pingTime: (techId: string, kind: "exercise" | "project", itemId: string, seconds: number) =>
    apiRequest<{ ok: boolean }>(
      `/devlabs/workspace/${encodeURIComponent(techId)}/${kind}/${encodeURIComponent(itemId)}/time`,
      { method: "POST", body: JSON.stringify({ seconds }) }
    ),

  runWorkspace: (
    techId: string,
    kind: "exercise" | "project",
    itemId: string,
    payload: {
      files: Record<string, string>;
      mode: "run" | "request";
      requests?: Array<{ method: string; url: string; headers?: Record<string, string>; body?: string }>;
      stdin?: string;
    }
  ) =>
    apiRequest<RunWorkspaceResponse>(
      `/devlabs/workspace/${encodeURIComponent(techId)}/${kind}/${encodeURIComponent(itemId)}/run`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  testWorkspace: (
    techId: string,
    kind: "exercise" | "project",
    itemId: string,
    files: Record<string, string>,
    milestoneId?: string | null
  ) =>
    apiRequest<TestWorkspaceResponse>(
      `/devlabs/workspace/${encodeURIComponent(techId)}/${kind}/${encodeURIComponent(itemId)}/test`,
      {
        method: "POST",
        body: JSON.stringify({ files, milestone_id: milestoneId ?? null }),
      }
    ),

  revealSolution: (techId: string, itemId: string) =>
    apiRequest<{ explanation: string; solution_files: Record<string, string>; xp_penalty: boolean }>(
      `/devlabs/workspace/${encodeURIComponent(techId)}/exercise/${encodeURIComponent(itemId)}/reveal`,
      { method: "POST" }
    ),

  // Database Lab
  getDatabaseOverview: () => apiRequest<DatabaseOverview>("/devlabs/database/overview"),

  runMongoQuery: (query: string) =>
    apiRequest<MongoQueryResult>("/devlabs/database/query", {
      method: "POST",
      body: JSON.stringify({ query }),
    }),

  resetMongoDataset: () =>
    apiRequest<{ reset: boolean; counts: Record<string, number>; collections: DatabaseOverview["collections"] }>(
      "/devlabs/database/reset",
      { method: "POST" }
    ),

  submitMongoChallenge: (challengeId: string, query: string) =>
    apiRequest<MongoChallengeSubmitResult>(
      `/devlabs/database/challenges/${encodeURIComponent(challengeId)}/submit`,
      { method: "POST", body: JSON.stringify({ query }) }
    ),
};
