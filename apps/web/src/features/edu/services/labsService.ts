import { apiRequest } from "../apiClient";
import type {
  AchievementItem,
  BackendApiTestResponse,
  DatabaseQueryResponse,
  LabDetail,
  LabListItem,
  LabSubmitResponse,
  RunCodeResponse,
  SupportedLanguage,
} from "../types/api";

export const labsService = {
  listLabs: (category?: string) =>
    apiRequest<LabListItem[]>(
      `/labs${category ? `?category=${encodeURIComponent(category)}` : ""}`
    ),

  getLab: (slugOrId: string) =>
    apiRequest<LabDetail>(`/labs/${encodeURIComponent(slugOrId)}`),

  submitLab: (slugOrId: string, code: string) =>
    apiRequest<LabSubmitResponse>(
      `/labs/${encodeURIComponent(slugOrId)}/submit`,
      {
        method: "POST",
        body: JSON.stringify({ code }),
      }
    ),

  runDatabaseQuery: (engine: "sql" | "mongodb" | "redis", query: string) =>
    apiRequest<DatabaseQueryResponse>("/labs/database/query", {
      method: "POST",
      body: JSON.stringify({ engine, query }),
    }),

  testBackendRequest: (payload: {
    code: string;
    method: "GET" | "POST" | "PUT" | "DELETE";
    url: string;
    headers?: Record<string, string>;
    body?: string;
  }) =>
    apiRequest<BackendApiTestResponse>("/labs/backend/request", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  runPlayground: (language: SupportedLanguage, code: string, stdin = "") =>
    apiRequest<RunCodeResponse>("/execution/playground", {
      method: "POST",
      body: JSON.stringify({ language, code, stdin }),
    }),

  getAchievements: () =>
    apiRequest<AchievementItem[]>("/progress/achievements"),
};
