import { apiRequest } from "../apiClient";
import type {
  ChallengeSubmissionHistoryItem,
  DebugChallengeSummary,
  DebugDifficulty,
  DebugExplainErrorResponse,
  DebugHintResponse,
  DebugReviewResponse,
  DebugRunResponse,
  DebugSubmitResponse,
  DebugTechnology,
  DebugTechnologyInfo,
  DebugTestResult,
  DebugWorkspaceDetail,
  DebuggingIntelligence,
  GenerateChallengeResponse,
} from "../types/debugging";

export const debuggingService = {
  getTechnologies: () => apiRequest<DebugTechnologyInfo[]>("/debugging/technologies"),

  listChallenges: (params?: { technology?: string; difficulty?: string }) => {
    const qs = new URLSearchParams();
    if (params?.technology && params.technology !== "all") {
      qs.set("technology", params.technology);
    }
    if (params?.difficulty && params.difficulty !== "all") {
      qs.set("difficulty", params.difficulty);
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<{ items: DebugChallengeSummary[]; total: number }>(
      `/debugging/challenges${suffix}`
    );
  },

  getWorkspace: (challengeId: string) =>
    apiRequest<DebugWorkspaceDetail>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}`
    ),

  saveWorkspace: (challengeId: string, files: Record<string, string>) =>
    apiRequest<{ saved: boolean }>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/workspace`,
      { method: "PUT", body: JSON.stringify({ files }) }
    ),

  resetWorkspace: (challengeId: string) =>
    apiRequest<{ files: Record<string, string> }>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/reset`,
      { method: "POST" }
    ),

  runCode: (
    challengeId: string,
    files: Record<string, string>,
    requests: Array<Record<string, unknown>> = []
  ) =>
    apiRequest<DebugRunResponse>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/run`,
      { method: "POST", body: JSON.stringify({ files, requests }) }
    ),

  submitSolution: (challengeId: string, files: Record<string, string>) =>
    apiRequest<DebugSubmitResponse>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/submit`,
      { method: "POST", body: JSON.stringify({ files }) }
    ),

  requestHint: (
    challengeId: string,
    files: Record<string, string>,
    level?: number,
    lastError = ""
  ) =>
    apiRequest<DebugHintResponse>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/hint`,
      {
        method: "POST",
        body: JSON.stringify({
          files,
          level: level ?? null,
          last_error: lastError,
        }),
      }
    ),

  explainError: (
    challengeId: string,
    files: Record<string, string>,
    errorOutput: string,
    failedTests: DebugTestResult[]
  ) =>
    apiRequest<DebugExplainErrorResponse>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/explain-error`,
      {
        method: "POST",
        body: JSON.stringify({
          files,
          error_output: errorOutput,
          failed_tests: failedTests,
        }),
      }
    ),

  unlockReview: (challengeId: string) =>
    apiRequest<DebugReviewResponse>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/review`,
      { method: "POST" }
    ),

  generateAdaptiveChallenge: (payload: {
    technology: DebugTechnology;
    topic?: string;
    difficulty?: DebugDifficulty;
    focus_concept?: string;
    force_new?: boolean;
  }) =>
    apiRequest<GenerateChallengeResponse>("/debugging/challenges/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getChallengeSubmissions: (challengeId: string) =>
    apiRequest<{ items: ChallengeSubmissionHistoryItem[]; total: number }>(
      `/debugging/challenges/${encodeURIComponent(challengeId)}/submissions`
    ),

  getIntelligence: (technology?: string) =>
    apiRequest<DebuggingIntelligence>(
      `/debugging/intelligence${
        technology && technology !== "all"
          ? `?technology=${encodeURIComponent(technology)}`
          : ""
      }`
    ),
};
