/**
 * TrainingArc — shared domain types.
 *
 * Single source of truth for the shapes used by apps/web, apps/mobile,
 * apps/desktop and the SQL schema in supabase/migrations.
 *
 * Rule: if a shape changes here, docs/PRD.md, contracts/schemas/ and the SQL
 * migrations must change in the same PR.
 */

/** E is the floor, SS is the ceiling. Rank is derived from level, never stored loose. */
export type Rank = "E" | "D" | "C" | "B" | "A" | "S" | "SS";

/** Which family a movement belongs to. Drives the skill tree and session builder. */
export type MovementFamily =
  | "push"
  | "pull"
  | "legs"
  | "core"
  | "skill"
  | "mobility"
  | "conditioning";

/** Rough difficulty ladder used for progression suggestions. */
export type Difficulty = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** Equipment a user owns. The session builder only prescribes what they have. */
export type Equipment =
  | "none"
  | "pullup_bar"
  | "rings"
  | "parallettes"
  | "resistance_bands"
  | "dip_bars"
  | "wall";

export interface Exercise {
  id: string;
  slug: string;
  name: string;
  family: MovementFamily;
  /** 1 = easiest regression, 10 = elite. */
  difficulty: Difficulty;
  equipment: Equipment[];
  /** What this movement unlocks once the user hits the target. */
  unlockedBy?: string[];
  /** Slug of the easier movement this replaces. */
  regressionOf?: string;
  /** Slug of the harder movement this leads to. */
  progressionOf?: string;
  /** Cue list shown under the set logger. Short, imperative, safe. */
  cues: string[];
  /** One-line "why it matters" line in shonen voice. */
  flavor: string;
  /** Movement-level safety note (e.g. "stop if shoulder pinches"). */
  safetyNote?: string;
}

export interface UserProfile {
  userId: string;
  handle: string;
  displayName: string;
  /** Self-reported, used only for tone + load scaling. Optional by design. */
  heightCm?: number;
  bodyweightKg?: number;
  /** Days per week the user can train. 2..6. */
  daysPerWeek: number;
  /** Minutes per session they actually have. 15..90. */
  sessionMinutes: number;
  equipment: Equipment[];
  /** The look they are chasing, in their own words. Used by SENSEI for tone. */
  goalArchetype: string;
  /** Tone of the critique engine. */
  critiqueStyle: CritiqueStyle;
  /** If true, no photos are accepted and critique is text-only. */
  photoOptOut: boolean;
  /** ISO date the current 16-week arc started. */
  arcStartedAt: string;
  level: number;
  xpTotal: number;
}

/**
 * Drill  = brutal but useful (opt-in)
 * Sensei = direct, balanced (default)
 * Senpai = encouraging, keeps the bar high
 * Silent = no LLM at all, deterministic rule-based critique (offline / quota-out)
 */
export type CritiqueStyle = "drill" | "sensei" | "senpai" | "silent";

export interface SessionSetLog {
  exerciseSlug: string;
  reps?: number;
  seconds?: number;
  weightKg?: number;
  /** Rate of perceived exertion 1..10. The single most useful number for SENSEI. */
  rpe?: number;
  /** How clean the reps felt: 1 = ugly, 5 = crisp. */
  formQuality?: 1 | 2 | 3 | 4 | 5;
}

export interface SessionLog {
  id: string;
  userId: string;
  questId: string;
  /** ISO timestamp. */
  startedAt: string;
  completedAt?: string;
  plannedMinutes: number;
  actualMinutes?: number;
  /** 1 = skipped, 5 = nailed it. Drives XP and SENSEI input. */
  completion: 1 | 2 | 3 | 4 | 5;
  sets: SessionSetLog[];
  /** Optional private storage path. Never a public URL. */
  photoPath?: string;
  notes?: string;
  xpAwarded: number;
}

export interface Quest {
  id: string;
  userId: string;
  /** ISO date (YYYY-MM-DD) the quest is for. */
  date: string;
  title: string;
  /** Short shonen-voice brief, 1-2 sentences. */
  brief: string;
  blocks: QuestBlock[];
  estimatedMinutes: number;
  xpReward: number;
  /** Set when the quest is a benchmark (e.g. "first strict pull-up"). */
  bossBattle?: {
    name: string;
    target: string;
    rewardTitle: string;
  };
  status: "open" | "done" | "skipped";
}

export interface QuestBlock {
  exerciseSlug: string;
  sets: number;
  /** Either reps or seconds, never both. */
  reps?: number;
  seconds?: number;
  restSeconds: number;
  note?: string;
}

/** Why a critique was requested. Each mode has its own brief. */
export type CritiqueMode =
  | "session_critique"
  | "weekly_audit"
  | "plan_adjust"
  | "form_photo"
  | "arc_review";

export interface CritiqueFix {
  /** What is wrong, in one sentence. */
  issue: string;
  /** The corrective action, concrete enough to do tomorrow. */
  fix: string;
  /** Optional drill slug or free-text drill. */
  drill?: string;
}

/**
 * The strict shape every SENSEI call must return.
 * Validated with zod at the API boundary; no free-form markdown from the model.
 */
export interface SenseiCritique {
  mode: CritiqueMode;
  /** Letter grade for the block being reviewed. */
  grade: "S" | "A" | "B" | "C" | "D" | "E";
  /** One line, in character, max ~120 chars. Shown as the headline. */
  headline: string;
  /** 2-4 sentences of substance. No insults, no medical claims. */
  verdict: string;
  /** Exactly 1-3 items. */
  fixes: CritiqueFix[];
  /** One thing that is genuinely working. Required: keeps critique usable. */
  keep: string;
  /** Suggested next-session tweak: volume/load/progression. */
  nextSession: {
    change: string;
    reason: string;
  };
  /** 0-100. Not a measure of worth; a measure of plan adherence + overload. */
  disciplineScore: number;
  /** True when the engine had to degrade to rules instead of a model. */
  fallback: boolean;
}

export interface XPEvent {
  id: string;
  userId: string;
  kind: "session" | "quest" | "boss" | "streak" | "critique_read" | "manual";
  amount: number;
  /** ISO timestamp. */
  at: string;
  refId?: string;
}

export interface RankInfo {
  rank: Rank;
  /** Inclusive level floor for the rank. */
  minLevel: number;
  title: string;
  /** Shown on the rank-up screen. Keep it original: no copyrighted characters. */
  blurb: string;
}
