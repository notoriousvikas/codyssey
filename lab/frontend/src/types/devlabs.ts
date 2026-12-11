export interface DevLabCategory {
  id: string;
  name: string;
  route: string;
  accent: string;
  tagline: string;
  blurb: string;
  done: number;
  total: number;
  xp_earned: number;
  time_spent_s: number;
  attempts: number;
}

export interface DevLabAchievement {
  code: string;
  title: string;
  description: string;
  unlocked?: boolean;
  unlocked_at?: string;
}

export interface DevLabDashboard {
  xp: number;
  level: number;
  next_level_xp: number;
  categories: DevLabCategory[];
  stats: {
    exercises_done: number;
    milestones_done: number;
    projects_done: number;
    db_done: number;
    techs_touched: number;
  };
  totals: {
    tests_passed: number;
    attempts: number;
    time_spent_s: number;
  };
  skills: string[];
  recent_attempts: Array<{
    key: string;
    at: string;
    passed: number;
    total: number;
    all_passed: boolean;
  }>;
  achievements: DevLabAchievement[];
  all_achievements: DevLabAchievement[];
}

export interface TechCard {
  id: string;
  category: string;
  label: string;
  short: string;
  runtime: "node" | "python";
  language: string;
  tagline: string;
  description: string;
  accent: string;
  stack: string[];
  modules: number;
  exercises: number;
  projects: number;
}

export interface RoadmapModule {
  id: string;
  title: string;
  summary: string;
  lesson: string;
  minutes: number;
  skills: string[];
  exercise_ids: string[];
  project_ids: string[];
  done: number;
  total: number;
  visited: boolean;
}

export interface ExerciseSummary {
  id: string;
  title: string;
  difficulty: string;
  xp: number;
  minutes: number;
  module: string;
  needs_mongo: boolean;
  status: string;
  attempts: number;
  best_passed: number;
  total: number;
}

export interface ProjectMilestoneSummary {
  id: string;
  title: string;
  xp: number;
  status: string;
  tests: number;
}

export interface ProjectSummary {
  id: string;
  title: string;
  difficulty: string;
  xp: number;
  summary: string;
  needs_mongo: boolean;
  status: string;
  milestones: ProjectMilestoneSummary[];
}

export interface TechDetail {
  tech: TechCard;
  roadmap: RoadmapModule[];
  exercises: Record<string, ExerciseSummary>;
  projects: Record<string, ProjectSummary>;
  provider_hint: { hosted_configured: boolean; execution_provider: string };
}

export interface TestResultItem {
  file: string;
  name: string;
  passed?: boolean;
  status?: string;
  message?: string;
  expected?: string;
  actual?: string;
  duration_ms?: number;
}

export interface ProjectMilestoneDetail {
  id: string;
  title: string;
  description: string;
  tasks: string[];
  xp: number;
  status: string;
  attempts: number;
  tests: TestResultItem[];
}

export interface WorkspaceDetail {
  tech: TechCard;
  kind: "exercise" | "project";
  id: string;
  title: string;
  difficulty: string;
  files: Record<string, string>;
  has_saved_workspace: boolean;
  progress: {
    status: string;
    attempts: number;
    best_passed: number;
    total: number;
    xp_awarded: number;
    time_spent_s: number;
    solution_revealed?: boolean;
  };
  needs_mongo: boolean;
  provider: string;
  language: string;
  runtime: "node" | "python";
  run_help: string;
  can_send_requests: boolean;
  // exercise fields
  statement?: string;
  requirements?: string[];
  hints?: string[];
  xp?: number;
  skills?: string[];
  module?: string;
  minutes?: number;
  tests?: TestResultItem[];
  required_files?: string[];
  attempts?: number;
  can_reveal_solution?: boolean;
  explanation?: string;
  solution_files?: Record<string, string>;
  // project fields
  summary?: string;
  overview?: string;
  use_case?: string;
  api?: Array<{ method: string; path: string; desc: string }>;
  architecture?: string;
  structure?: string[];
  final_xp?: number;
  milestones?: ProjectMilestoneDetail[];
  final_tests?: number;
}

export interface RunWorkspaceResponse {
  status: string;
  output: string;
  exit_code: number | null;
  responses: Array<{
    status_code: number;
    headers: Record<string, string>;
    body: string;
    error?: string;
    response_time_ms: number;
  }>;
  duration_ms?: number;
  provider?: string;
  isolation?: string;
}

export interface TestWorkspaceResponse {
  status: string;
  tests: TestResultItem[];
  passed: number;
  total: number;
  all_passed: boolean;
  output: string;
  duration_ms?: number;
  provider?: string;
  isolation?: string;
  xp_awarded: number;
  achievements: DevLabAchievement[];
  attempts: number;
  item_status: string;
  explanation?: string;
  solution_files?: Record<string, string>;
  project_complete?: boolean;
  scope?: string;
  milestones?: Record<string, string>;
}

export interface MongoCollectionInfo {
  name: string;
  count: number;
  sample: Record<string, unknown>[];
  indexes: Array<{ name: string; key: Record<string, number> }>;
  fields: string[];
}

export interface MongoChallenge {
  id: string;
  topic: string;
  difficulty: string;
  xp: number;
  kind: "read" | "write" | "index";
  prompt: string;
  collection: string;
  hint: string;
  status: string;
  attempts: number;
}

export interface DatabaseOverview {
  db_online: boolean;
  db_error: string | null;
  collections: MongoCollectionInfo[];
  challenges: MongoChallenge[];
}

export interface MongoQueryResult {
  ok: boolean;
  method: string;
  kind: "read" | "write";
  result: unknown;
  columns: string[];
  count: number | null;
  truncated: boolean;
  execution_ms: number;
  explain?: boolean;
  count_before?: number;
  count_after?: number;
  collection?: string;
  collection_tail?: Record<string, unknown>[];
}

export interface MongoChallengeSubmitResult {
  passed: boolean;
  detail: string;
  student_result: unknown;
  challenge: string;
  xp: number;
  xp_awarded: number;
  achievements: DevLabAchievement[];
  status: string;
  attempts: number;
}
