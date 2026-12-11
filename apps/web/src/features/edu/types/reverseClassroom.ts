export type DifficultyLevel = "beginner" | "intermediate" | "advanced";
export type LanguageMode = "en" | "hi" | "auto";
export type InteractionMode = "voice" | "text";
export type EvaluationConfidence = "high" | "medium" | "low";

export type StudentMood = "curious" | "confused" | "aha" | "silly" | "challenging";

export interface SubjectCategory {
  id: string;
  name: string;
  description: string;
  topics: string[];
}

export interface AIStudentProfile {
  name: string;
  role: string;
  personality: string;
  avatar_style: string;
}

export interface ReverseClassroomCatalog {
  subjects: SubjectCategory[];
  difficulties: DifficultyLevel[];
  ai_student: AIStudentProfile;
}

export interface ClassroomMessage {
  id: string;
  role: "student" | "teacher";
  content: string;
  mood?: StudentMood | string;
  question_type?: string;
  language_code?: string;
  input_mode?: "text" | "voice";
  timestamp: string;
}

export interface SessionState {
  current_topic: string;
  current_subtopic: string;
  turns_completed: number;
  questions_asked: string[];
  concepts_discussed: string[];
  open_doubts: string[];
  misconceptions_identified: string[];
  rubric_concepts: string[];
  suggest_conclude: boolean;
  max_turns_reached: boolean;
}

export interface RagSourceRef {
  id: string;
  title: string;
  source: string;
  topic: string;
}

export interface EvaluationDimension {
  name: string;
  weight: number;
  score: number;
  evidence: string;
  feedback: string;
}

export interface TaughtWellItem {
  concept: string;
  evidence: string;
}

export interface StruggledItem {
  issue: string;
  evidence: string;
}

export interface BestTeachingMoment {
  excerpt: string;
  why_effective: string;
}

export interface NextTopicRecommendation {
  subject: string;
  topic: string;
  reason: string;
}

export interface FinalEvaluation {
  overall_score: number;
  evaluation_confidence: EvaluationConfidence;
  confidence_note: string;
  dimensions: EvaluationDimension[];
  what_you_taught_well: TaughtWellItem[];
  where_you_struggled: StruggledItem[];
  best_teaching_moment: BestTeachingMoment;
  concepts_to_revise: string[];
  ai_student_feedback: string;
  next_classroom_recommendation: NextTopicRecommendation;
  evaluated_at: string;
}

export interface ReverseClassroomSession {
  id: string;
  student_id: string;
  subject: string;
  topic: string;
  title: string;
  difficulty: DifficultyLevel;
  language: LanguageMode;
  interaction_mode: InteractionMode;
  detected_language?: string;
  is_custom_subject?: boolean;
  is_custom_topic: boolean;
  ai_student: AIStudentProfile;
  status: "active" | "completed";
  conversation_history: ClassroomMessage[];
  session_state: SessionState;
  rag_sources: RagSourceRef[];
  created_at: string;
  updated_at: string;
  ended_at: string | null;
  duration_seconds: number;
  final_evaluation: FinalEvaluation | null;
}

export interface SessionSummary {
  id: string;
  subject: string;
  topic: string;
  title: string;
  difficulty: DifficultyLevel;
  language: LanguageMode;
  status: "active" | "completed";
  turns_completed: number;
  overall_score: number | null;
  evaluation_confidence?: EvaluationConfidence | null;
  concepts_discussed: string[];
  created_at: string;
  updated_at: string;
  ended_at: string | null;
  duration_seconds: number;
}

export interface TeachingPerformanceDashboard {
  student_id: string;
  sessions_completed: number;
  active_sessions: number;
  average_teaching_score: number;
  average_technical_accuracy: number;
  average_explanation_clarity: number;
  average_depth: number;
  concepts_mastered: string[];
  topics_mastered: string[];
  recent_sessions: SessionSummary[];
}

export interface CreateSessionPayload {
  subject: string;
  topic: string;
  title?: string;
  difficulty: DifficultyLevel;
  language?: LanguageMode;
  interaction_mode?: InteractionMode;
  is_custom_subject?: boolean;
  is_custom_topic?: boolean;
}

export interface TeacherMessageResponse {
  session: ReverseClassroomSession;
  teacher_message: ClassroomMessage;
  student_message: ClassroomMessage;
  rag_sources_used: RagSourceRef[];
}

export interface VoiceTurnResponse extends TeacherMessageResponse {
  transcript: string;
  detected_language: string;
  response_language: string;
  audio_base64: string | null;
  audio_mime_type: string | null;
  tts_error: string | null;
}
