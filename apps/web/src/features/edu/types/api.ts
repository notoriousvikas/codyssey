export type Difficulty = "Easy" | "Medium" | "Hard";
export type SupportedLanguage = "python" | "javascript" | "java" | "cpp";
export type ProblemStatus = "solved" | "attempted" | "unsolved";

export interface StudentStats {
  overall_progress_percent: number;
  current_streak_days: number;
  problems_solved: number;
  total_problems: number;
  projects_completed: number;
  total_projects: number;
  lab_completion_percent: number;
  xp: number;
  level: number;
  next_level_xp: number;
}

export interface LabCategorySummary {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  accent_color: string;
  total_modules: number;
  completed_modules: number;
  status: "active" | "coming_soon";
  route: string;
}

export interface LearningPathSummary {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  progress_percent: number;
  completed_steps: number;
  total_steps: number;
  estimated_hours: number;
  next_item_title: string;
  next_item_route: string;
}

export interface RecentAttemptItem {
  problem_id: string;
  slug: string;
  title: string;
  difficulty: string;
  verdict: string;
  language: string;
  attempted_at: string;
}

export interface RecommendedChallengeItem {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  topics: string[];
  xp_reward: number;
  reason: string;
}

export interface ContinueLearningItem {
  title: string;
  category: string;
  subtitle: string;
  progress_percent: number;
  route: string;
}

export interface DashboardResponse {
  student_name: string;
  username: string;
  avatar_initials: string;
  stats: StudentStats;
  continue_learning: ContinueLearningItem;
  recommended_challenges: RecommendedChallengeItem[];
  recently_attempted: RecentAttemptItem[];
  learning_paths: LearningPathSummary[];
  lab_categories: LabCategorySummary[];
}

export interface ProblemListItem {
  id: string;
  number: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  supported_languages: SupportedLanguage[];
  acceptance_rate: number;
  xp_reward: number;
  is_daily_challenge: boolean;
  status: ProblemStatus;
  bookmarked: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestCasePublic {
  id: string;
  input: string;
  expected_output: string;
  is_sample: boolean;
}

export interface DiscussionPost {
  id: string;
  author: string;
  title: string;
  content: string;
  upvotes: number;
  created_at: string;
}

export interface ProblemDetail extends ProblemListItem {
  statement: string;
  examples: ProblemExample[];
  constraints: string[];
  hints: string[];
  editorial: string;
  starter_code: Record<SupportedLanguage, string>;
  sample_test_cases: TestCasePublic[];
  discussions: DiscussionPost[];
}

export interface TestCaseResult {
  test_case_id: string;
  passed: boolean;
  input: string;
  expected_output: string;
  actual_output: string;
  stderr?: string | null;
  execution_time_ms: number;
  is_sample: boolean;
}

export interface RunCodeResponse {
  verdict: string;
  passed_count: number;
  total_count: number;
  execution_time_ms: number;
  memory_kb: number;
  stdout: string;
  stderr: string;
  compile_error?: string | null;
  results: TestCaseResult[];
}

export interface SubmissionRecord {
  id: string;
  problem_id: string;
  problem_title: string;
  user_id: string;
  language: string;
  code: string;
  verdict: string;
  passed_count: number;
  total_count: number;
  execution_time_ms: number;
  memory_kb: number;
  xp_awarded: number;
  compile_error?: string | null;
  stderr?: string | null;
  results: TestCaseResult[];
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  username: string;
  full_name: string;
  avatar_initials: string;
  level: number;
  xp: number;
  problems_solved: number;
  streak_days: number;
}

export type ProjectDifficulty = "Beginner" | "Intermediate" | "Advanced" | "Expert";

export interface ProjectRequirement {
  id: string;
  title: string;
  category: string;
  description: string;
  points: number;
}

export interface ProjectListItem {
  id: string;
  slug: string;
  title: string;
  difficulty: ProjectDifficulty;
  category: string;
  tagline: string;
  xp_reward: number;
  estimated_hours: number;
  tags: string[];
  completed: boolean;
  best_score: number;
}

export interface ProjectDetail extends ProjectListItem {
  description: string;
  instructions: string[];
  files: Record<string, string>;
  requirements: ProjectRequirement[];
}

export interface RequirementEvaluation {
  requirement_id: string;
  title: string;
  category: string;
  passed: boolean;
  points_earned: number;
  points_possible: number;
  feedback: string;
}

export interface ProjectEvaluationResponse {
  id: string;
  project_id: string;
  project_title: string;
  score: number;
  max_score: number;
  percentage: number;
  passed: boolean;
  xp_awarded: number;
  completed_requirements: RequirementEvaluation[];
  missing_requirements: RequirementEvaluation[];
  submitted_at: string;
}

export type LabCategory = "frontend" | "backend" | "database" | "cs" | "aiml";

export interface LabTask {
  id: string;
  title: string;
  points: number;
}

export interface LabListItem {
  id: string;
  slug: string;
  title: string;
  category: LabCategory;
  subcategory: string;
  difficulty: string;
  objective: string;
  xp_reward: number;
  completed: boolean;
}

export interface LabDetail extends LabListItem {
  concept_intro: string;
  instructions: string[];
  starter_code: string;
  language: string;
  hints: string[];
  tasks: LabTask[];
  sample_data?: Record<string, any> | null;
}

export interface LabSubmitResponse {
  lab_id: string;
  score: number;
  max_score: number;
  passed: boolean;
  xp_awarded: number;
  completed_tasks: string[];
  missing_tasks: string[];
  submitted_at: string;
}

export interface DatabaseQueryResponse {
  success: boolean;
  engine: string;
  columns: string[];
  rows: Record<string, any>[];
  raw_output: string;
  execution_time_ms: number;
  error?: string | null;
}

export interface BackendApiTestResponse {
  status_code: number;
  headers: Record<string, string>;
  body: string;
  response_time_ms: number;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  xp_bonus: number;
  unlocked: boolean;
}
