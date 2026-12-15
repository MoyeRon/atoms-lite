export type RuntimeMode = "live" | "backup" | "fallback";

export type TrackId = "A" | "B";

export type AgentRole = "pm" | "dev_a" | "dev_b" | "judge";

export type AppCategory =
  | "kanban"
  | "directory"
  | "calculator"
  | "portfolio"
  | "custom";

export interface PrdSpec {
  title: string;
  subtitle: string;
  tagline: string;
  category: AppCategory;
  targetUsers: string[];
  problem: string;
  coreFeatures: { title: string; desc: string }[];
  stateSchemaSummary: string;
  trackABrief: string;
  trackBBrief: string;
  handoffNote: string;
}

export interface QaCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface QaReport {
  passed: boolean;
  checks: QaCheck[];
  htmlBytes: number;
  syntaxValid: boolean;
}

export interface TrackScore {
  structure: number;
  interactivity: number;
  persistence: number;
  fitAndCraft: number;
  total: number;
  strengths: string[];
  weaknesses: string[];
}

export interface TrackArtifact {
  track: TrackId;
  agentName: string;
  personaTitle: string;
  styleTag: string;
  status: "pending" | "running" | "done" | "error";
  mode: RuntimeMode;
  html: string;
  durationMs: number;
  bytes: number;
  qa?: QaReport;
  error?: string;
}

export interface JudgeScorecard {
  winner: TrackId;
  verdict: string;
  trackA: TrackScore;
  trackB: TrackScore;
  evaluatedBy: RuntimeMode;
}

export interface AgentLogEntry {
  id: string;
  role: AgentRole;
  agentName: string;
  stage: string;
  message: string;
  timestamp: number;
  track?: TrackId;
  kind?: "info" | "handoff" | "warn" | "success";
}

export interface ProjectRecord {
  id: string;
  idea: string;
  title: string;
  tagline: string;
  category: AppCategory;
  status: "running" | "completed" | "cancelled" | "failed";
  runtimeMode: RuntimeMode;
  winnerTrack: TrackId | null;
  selectedTrack: TrackId;
  prd: PrdSpec | null;
  logs: AgentLogEntry[];
  trackA: TrackArtifact | null;
  trackB: TrackArtifact | null;
  judge: JudgeScorecard | null;
  isPreset: boolean;
  createdAt: number;
  updatedAt: number;
}

export type ProjectSummary = Omit<ProjectRecord, "trackA" | "trackB" | "logs"> & {
  trackAScore: number | null;
  trackBScore: number | null;
  trackAMode: RuntimeMode | null;
  trackBMode: RuntimeMode | null;
  logCount: number;
};

export type SseEvent =
  | { type: "meta"; projectId: string; idea: string; title: string }
  | { type: "mode"; mode: RuntimeMode; reason?: string }
  | { type: "stage"; stage: "pm" | "race" | "judge"; status: "start" | "done" }
  | { type: "log"; entry: AgentLogEntry }
  | { type: "prd"; prd: PrdSpec; mode: RuntimeMode }
  | {
      type: "track:progress";
      track: TrackId;
      status: "running";
      bytes: number;
      elapsedMs: number;
      phase: string;
      mode: RuntimeMode;
    }
  | { type: "track:done"; track: TrackId; artifact: TrackArtifact }
  | { type: "judge"; scorecard: JudgeScorecard }
  | { type: "complete"; project: ProjectRecord }
  | { type: "cancelled"; project: ProjectRecord }
  | { type: "error"; message: string }
  | { type: "heartbeat"; timestamp: number };
