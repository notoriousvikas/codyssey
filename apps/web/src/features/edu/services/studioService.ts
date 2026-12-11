import { apiRequest } from "../apiClient";
import type {
  ProjectDetail,
  ProjectEvaluationResponse,
  ProjectListItem,
} from "../types/api";

export const studioService = {
  listProjects: (filters: { difficulty?: string; search?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.difficulty) params.set("difficulty", filters.difficulty);
    if (filters.search) params.set("search", filters.search);
    const qs = params.toString();
    return apiRequest<ProjectListItem[]>(`/projects${qs ? `?${qs}` : ""}`);
  },

  getProject: (slugOrId: string) =>
    apiRequest<ProjectDetail>(`/projects/${encodeURIComponent(slugOrId)}`),

  submitProject: (slugOrId: string, files: Record<string, string>) =>
    apiRequest<ProjectEvaluationResponse>(
      `/projects/${encodeURIComponent(slugOrId)}/submit`,
      {
        method: "POST",
        body: JSON.stringify({ files }),
      }
    ),
};
