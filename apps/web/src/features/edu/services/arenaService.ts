import { apiRequest } from "../apiClient";
import type {
  DiscussionPost,
  PaginatedResponse,
  ProblemDetail,
  ProblemListItem,
  RunCodeResponse,
  SubmissionRecord,
  SupportedLanguage,
} from "../types/api";

export interface ProblemFilters {
  search?: string;
  difficulty?: string;
  language?: string;
  topic?: string;
  status?: string;
  bookmarked_only?: boolean;
  page?: number;
  page_size?: number;
}

export const arenaService = {
  listProblems: (filters: ProblemFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== "" && val !== false) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiRequest<PaginatedResponse<ProblemListItem>>(
      `/problems${qs ? `?${qs}` : ""}`
    );
  },

  getProblem: (slugOrId: string) =>
    apiRequest<ProblemDetail>(`/problems/${encodeURIComponent(slugOrId)}`),

  toggleBookmark: (problemId: string) =>
    apiRequest<{ problem_id: string; bookmarked: boolean }>(
      `/problems/${encodeURIComponent(problemId)}/bookmark`,
      { method: "POST" }
    ),

  addDiscussion: (problemId: string, title: string, content: string) =>
    apiRequest<DiscussionPost>(
      `/problems/${encodeURIComponent(problemId)}/discussions`,
      {
        method: "POST",
        body: JSON.stringify({ title, content }),
      }
    ),

  runCode: (payload: {
    problem_id: string;
    language: SupportedLanguage;
    code: string;
    custom_input?: string;
  }) =>
    apiRequest<RunCodeResponse>("/execution/run", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  submitCode: (payload: {
    problem_id: string;
    language: SupportedLanguage;
    code: string;
  }) =>
    apiRequest<SubmissionRecord>("/submissions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listSubmissions: (problemId?: string) => {
    const qs = problemId ? `?problem_id=${encodeURIComponent(problemId)}` : "";
    return apiRequest<SubmissionRecord[]>(`/submissions${qs}`);
  },
};
