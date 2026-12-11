import { API_BASE, apiRequest, getAuthHeaders } from '../apiClient'
import type {
  LearningRoadmap,
  MentorChatHistoryResponse,
  MentorChatResponse,
  MentorOverviewResponse,
  WeeklyProgressReport,
} from '../types/mentor'

export const mentorService = {
  getOverview(): Promise<MentorOverviewResponse> {
    return apiRequest<MentorOverviewResponse>('/mentor/overview')
  },
  getRoadmap(): Promise<LearningRoadmap> {
    return apiRequest<LearningRoadmap>('/mentor/roadmap')
  },
  updateRoadmapGoal(careerGoal: string): Promise<LearningRoadmap> {
    return apiRequest<LearningRoadmap>('/mentor/roadmap', {
      method: 'POST',
      body: JSON.stringify({ career_goal: careerGoal }),
    })
  },
  getWeeklyReport(): Promise<WeeklyProgressReport> {
    return apiRequest<WeeklyProgressReport>('/mentor/weekly-report')
  },
  getChatHistory(): Promise<MentorChatHistoryResponse> {
    return apiRequest<MentorChatHistoryResponse>('/mentor/chat')
  },
  sendChatMessage(message: string): Promise<MentorChatResponse> {
    return apiRequest<MentorChatResponse>('/mentor/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  },
  clearChatHistory(): Promise<{ status: string }> {
    return apiRequest<{ status: string }>('/mentor/chat', {
      method: 'DELETE',
    })
  },
  async speak(text: string): Promise<Blob> {
    const res = await fetch(`${API_BASE}/mentor/speak`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ text }),
    })
    if (!res.ok) {
      throw new Error(`TTS request failed (${res.status})`)
    }
    return res.blob()
  },
}
