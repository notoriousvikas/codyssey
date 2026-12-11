export interface LanguageUsage {
  language: string
  submissions: number
  accepted: number
  accuracy_percent: number
}

export interface TopicPerformance {
  topic: string
  attempts: number
  solved: number
  failed: number
  accuracy_percent: number
}

export interface AchievementSummary {
  id: string
  title: string
  description: string
  icon: string
  xp_bonus: number
  unlocked_at?: string | null
}

export interface StudentActivitySnapshot {
  user_id: string
  username: string
  full_name: string
  level: number
  xp: number
  streak_days: number
  completed_labs: number
  total_labs: number
  incomplete_lab_titles: string[]
  problems_solved: number
  total_problems: number
  total_submissions: number
  accepted_submissions: number
  failed_submissions: number
  accuracy_percent: number
  total_time_spent_seconds: number
  avg_solve_time_seconds: number
  languages_used: LanguageUsage[]
  topic_performance: TopicPerformance[]
  projects_completed: number
  total_projects: number
  in_progress_projects: string[]
  debug_attempts: number
  debug_solved: number
  debug_weak_categories: string[]
  devlab_attempts: number
  devlab_passed: number
  reverse_classroom_sessions: number
  reverse_classroom_avg_score: number
  active_days_last_7: number
  submissions_last_7_days: number
  solved_last_7_days: number
  recent_achievements: AchievementSummary[]
}

export interface StrengthWeaknessItem {
  title: string
  kind: 'strength' | 'weakness'
  evidence: string
  metric_label: string
  score_percent: number
}

export interface MentorInsight {
  id: string
  title: string
  detail: string
  category: 'progress' | 'weakness' | 'practice' | 'speed' | 'consistency' | 'project'
  sentiment: 'positive' | 'warning' | 'neutral'
  evidence: string
}

export interface MentorRecommendation {
  id: string
  title: string
  category: 'lab' | 'challenge' | 'project' | 'concept' | 'career'
  why_recommended: string
  action_label: string
  route: string
  target_id?: string | null
  priority: 'high' | 'medium' | 'low'
}

export interface MentorOverviewResponse {
  greeting: string
  mentor_summary: string
  ai_powered: boolean
  career_goal: string
  snapshot: StudentActivitySnapshot
  strengths: StrengthWeaknessItem[]
  weaknesses: StrengthWeaknessItem[]
  insights: MentorInsight[]
  recommendations: MentorRecommendation[]
}

export interface RoadmapStep {
  id: string
  phase: number
  title: string
  category: 'strength' | 'fundamental' | 'technology' | 'lab' | 'challenge' | 'project'
  description: string
  why: string
  status: 'completed' | 'in_progress' | 'upcoming'
  route?: string | null
  target_label?: string | null
}

export interface LearningRoadmap {
  user_id: string
  career_goal: string
  summary: string
  ai_powered: boolean
  progress_percent: number
  current_strengths: string[]
  missing_fundamentals: string[]
  next_technologies: string[]
  steps: RoadmapStep[]
  updated_at: string
}

export interface WeeklyProgressReport {
  user_id: string
  period_label: string
  ai_powered: boolean
  headline: string
  consistency_score: number
  active_days: number
  challenges_completed: number
  submissions_count: number
  accuracy_percent: number
  skills_improved: string[]
  weak_areas: string[]
  achievements: AchievementSummary[]
  areas_requiring_attention: string[]
  next_week_goals: string[]
  narrative: string
}

export interface MentorChatMessage {
  id: string
  role: 'user' | 'mentor'
  content: string
  created_at: string
  suggested_routes: MentorRecommendation[]
}

export interface MentorChatHistoryResponse {
  user_id: string
  messages: MentorChatMessage[]
}

export interface MentorChatResponse {
  user_message: MentorChatMessage
  mentor_message: MentorChatMessage
  ai_powered: boolean
}
