export type DebugTechnology = "node-express" | "python-fastapi" | "mongodb";
export type DebugDifficulty = "beginner" | "intermediate" | "advanced";

export interface DebugTopicOption {
  id: string;
  label: string;
}

export interface DebugTechnologyInfo {
  id: DebugTechnology;
  label: string;
  short: string;
  lab_category: string;
  runtime: string;
  monaco_language: string;
  accent: string;
  entry: string;
  concepts: string[];
  topics: DebugTopicOption[];
}

export interface DebugChallengeSummary {
  id: string;
  title: string;
  scenario?: string;
  technology: DebugTechnology;
  topic?: string;
  lab_category: string;
  difficulty: DebugDifficulty;
  version?: string;
  learning_concept: string;
  mistake_category: string;
  xp: number;
  problem_description: string;
  requirements: string[];
  expected_behaviour: string;
  evaluation_criteria: string[];
  related_concepts: string[];
  source: "curated" | "ai_generated";
  file_count: number;
  bug_count?: number;
  status?: "not_started" | "in_progress" | "solved";
  attempts?: number;
  targets_weak_area?: boolean;
}

export interface DebugHintEntry {
  level: number;
  level_name: string;
  hint: string;
  ai_powered: boolean;
}

export interface NormalizedMistakeItem {
  bug_id: string;
  title: string;
  category: string;
  label: string;
  concept: string;
  technology: string;
  severity: "low" | "medium" | "high" | string;
  fixed: boolean;
  evidence: string;
}

export interface RepeatedMistakeItem {
  category: string;
  label: string;
  concept: string;
  severity?: string;
  count: number;
  fixed_count?: number;
  challenge_count: number;
  last_seen?: string;
  description: string;
}

export interface ConceptMasteryItem {
  concept: string;
  label: string;
  mistake_count?: number;
  successful_fixes?: number;
  failures: number;
  successes: number;
  mastery_pct: number;
  recent_fix_streak?: number;
  status?: "weak" | "improving" | "improved" | "strong";
  last_seen?: string;
}

export interface HintUsageStats {
  total_hints_used: number;
  avg_hints_per_challenge: number;
  hints_by_concept: Array<{ concept: string; label: string; count: number }>;
}

export interface ImprovementPoint {
  index: number;
  challenge_id: string;
  challenge_title: string;
  solved: boolean;
  pass_ratio: number;
  cumulative_solve_rate: number;
  timestamp: string;
}

export interface ChallengeSubmissionHistoryItem {
  id: string;
  challenge_id: string;
  challenge_version?: string;
  attempt_number: number;
  solved: boolean;
  execution_status: string;
  passed_count: number;
  total_tests: number;
  duration_ms: number;
  mistake_category: string;
  fixed_bugs: NormalizedMistakeItem[];
  unresolved_bugs: NormalizedMistakeItem[];
  student_improved: boolean;
  improvement_summary: string;
  timestamp: string;
}

export interface DebugWorkspaceDetail extends DebugChallengeSummary {
  tech_label: string;
  monaco_language: string;
  runtime: string;
  files: Record<string, string>;
  has_saved_workspace: boolean;
  status: "not_started" | "in_progress" | "solved";
  attempts: number;
  hint_level: number;
  hints_given: DebugHintEntry[];
  can_review_solution: boolean;
  previous_mistakes: RepeatedMistakeItem[];
  submission_history?: ChallengeSubmissionHistoryItem[];
  solution_files?: Record<string, string>;
  bug_explanations?: string[];
}

export interface DebugTestResult {
  file: string;
  name: string;
  passed: boolean;
  message?: string;
}

export interface DebugRunResponse {
  status: string;
  output: string;
  duration_ms: number;
  provider: string;
  isolation: string;
  correlation_id?: string;
  responses: Array<{
    status_code: number;
    body: string;
    response_time_ms: number;
    error?: string;
  }>;
  error: string | null;
}

export interface DebugSubmitResponse {
  submission_id: string;
  correlation_id?: string;
  challenge_version?: string;
  attempt_number: number;
  solved: boolean;
  unchanged: boolean;
  status: string;
  passed: number;
  total: number;
  tests: DebugTestResult[];
  passed_test_cases?: Array<{ name: string; file: string }>;
  failed_tests: DebugTestResult[];
  compiler_errors?: string[];
  runtime_errors?: string[];
  output: string;
  duration_ms: number;
  provider: string;
  isolation: string;
  mistake_category: string;
  concept_involved: string;
  detected_mistakes?: NormalizedMistakeItem[];
  fixed_bugs?: NormalizedMistakeItem[];
  unresolved_bugs?: NormalizedMistakeItem[];
  student_improved?: boolean;
  improvement_summary?: string;
  xp_awarded: number;
  can_review_solution: boolean;
  solution_files?: Record<string, string>;
  bug_explanations?: string[];
}

export interface DebugHintResponse {
  level: number;
  level_name: string;
  hint: string;
  ai_powered: boolean;
  max_level: number;
  has_next_hint: boolean;
  hints_given: DebugHintEntry[];
}

export interface DebugExplainErrorResponse {
  explanation: string;
  ai_powered: boolean;
  related_concepts: string[];
  previous_mistakes: RepeatedMistakeItem[];
}

export interface DebugReviewResponse {
  challenge_id: string;
  solved: boolean;
  attempts: number;
  solution_files: Record<string, string>;
  bug_explanations?: string[];
  expected_behaviour: string;
  evaluation_criteria: string[];
  xp_penalty: boolean;
}

export interface DebuggingIntelligence {
  student_id: string;
  insight: string;
  challenges_solved: number;
  challenges_attempted: number;
  total_submissions: number;
  total_attempts?: number;
  average_attempts: number;
  recommended_difficulty: DebugDifficulty;
  difficulty_by_tech: Record<string, DebugDifficulty>;
  most_repeated_mistakes: RepeatedMistakeItem[];
  new_mistakes?: RepeatedMistakeItem[];
  weakest_concepts: ConceptMasteryItem[];
  improved_concepts?: ConceptMasteryItem[];
  strongest_concepts: ConceptMasteryItem[];
  concepts_requiring_revision: string[];
  frequently_failed_tests: Array<{ test_name: string; count: number }>;
  hint_usage?: HintUsageStats;
  improvement_trend: ImprovementPoint[];
  recommended_next_challenge: DebugChallengeSummary | null;
  groq_enabled: boolean;
}

export interface GenerateChallengeResponse {
  challenge: DebugChallengeSummary;
  generated: boolean;
  verified: boolean;
  rag_sources?: Array<{ id: string; title: string; doc_type: string; score: number }>;
  reason: string;
  correlation_id?: string;
}
