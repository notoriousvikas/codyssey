import { API_BASE, ApiError, apiRequest, getAuthHeaders } from '../apiClient'
import type {
  CreateSessionPayload,
  LanguageMode,
  ReverseClassroomCatalog,
  ReverseClassroomSession,
  SessionSummary,
  TeacherMessageResponse,
  TeachingPerformanceDashboard,
  VoiceTurnResponse,
} from '../types/reverseClassroom'

export const reverseClassroomService = {
  getCatalog(): Promise<ReverseClassroomCatalog> {
    return apiRequest<ReverseClassroomCatalog>("/reverse-classroom/catalog");
  },

  getPerformance(): Promise<TeachingPerformanceDashboard> {
    return apiRequest<TeachingPerformanceDashboard>("/reverse-classroom/performance");
  },

  listSessions(limit = 30): Promise<{ items: SessionSummary[]; total: number }> {
    return apiRequest<{ items: SessionSummary[]; total: number }>(
      `/reverse-classroom/sessions?limit=${limit}`
    );
  },

  createSession(payload: CreateSessionPayload): Promise<ReverseClassroomSession> {
    return apiRequest<ReverseClassroomSession>("/reverse-classroom/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getSession(sessionId: string): Promise<ReverseClassroomSession> {
    return apiRequest<ReverseClassroomSession>(
      `/reverse-classroom/sessions/${encodeURIComponent(sessionId)}`
    );
  },

  updateLanguage(
    sessionId: string,
    language: LanguageMode
  ): Promise<ReverseClassroomSession> {
    return apiRequest<ReverseClassroomSession>(
      `/reverse-classroom/sessions/${encodeURIComponent(sessionId)}/language`,
      {
        method: "PATCH",
        body: JSON.stringify({ language }),
      }
    );
  },

  sendMessage(
    sessionId: string,
    content: string,
    language?: LanguageMode
  ): Promise<TeacherMessageResponse> {
    return apiRequest<TeacherMessageResponse>(
      `/reverse-classroom/sessions/${encodeURIComponent(sessionId)}/message`,
      {
        method: "POST",
        body: JSON.stringify({ content, language }),
      }
    );
  },

  async sendVoiceTurn(
    sessionId: string,
    audioBlob: Blob,
    language?: LanguageMode
  ): Promise<VoiceTurnResponse> {
    const form = new FormData();
    const ext = audioBlob.type.includes("wav")
      ? "wav"
      : audioBlob.type.includes("mp4") || audioBlob.type.includes("m4a")
      ? "m4a"
      : audioBlob.type.includes("ogg")
      ? "ogg"
      : "webm";
    form.append("audio", audioBlob, `recording.${ext}`);
    if (language) {
      form.append("language", language);
    }

    const response = await fetch(
      `${API_BASE}/reverse-classroom/sessions/${encodeURIComponent(sessionId)}/voice-turn`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: form,
      }
    );

    if (!response.ok) {
      let message = `Voice request failed (${response.status})`;
      try {
        const errBody = await response.json();
        message = errBody?.detail?.message || errBody?.detail || message;
      } catch {
        // ignore parse failure
      }
      throw new ApiError(response.status, message);
    }

    return response.json() as Promise<VoiceTurnResponse>;
  },

  async fetchTtsAudioUrl(
    sessionId: string,
    text: string,
    languageCode = "en-IN"
  ): Promise<string> {
    const response = await fetch(
      `${API_BASE}/reverse-classroom/sessions/${encodeURIComponent(sessionId)}/tts`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ text, language_code: languageCode }),
      }
    );
    if (!response.ok) {
      let message = `TTS failed (${response.status})`;
      try {
        const errBody = await response.json();
        message = errBody?.detail?.message || errBody?.detail || message;
      } catch {
        // ignore
      }
      throw new ApiError(response.status, message);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  },

  endSession(sessionId: string): Promise<ReverseClassroomSession> {
    return apiRequest<ReverseClassroomSession>(
      `/reverse-classroom/sessions/${encodeURIComponent(sessionId)}/end`,
      {
        method: "POST",
      }
    );
  },
};
