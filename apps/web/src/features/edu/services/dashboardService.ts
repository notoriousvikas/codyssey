import { apiRequest } from "../apiClient";
import type { DashboardResponse, LeaderboardEntry } from "../types/api";

export const dashboardService = {
  getDashboard: () => apiRequest<DashboardResponse>("/progress/dashboard"),
  getLeaderboard: () => apiRequest<LeaderboardEntry[]>("/leaderboard"),
};
