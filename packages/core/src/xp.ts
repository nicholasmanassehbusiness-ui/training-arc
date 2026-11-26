/**
 * TrainingArc — XP, level and streak math.
 *
 * These numbers are the contract. The web app, the mobile app and the SQL
 * triggers must all agree; if you change a constant here, update docs/PRD.md §9
 * in the same commit.
 */
import type { SessionLog } from "./types";

export const MAX_LEVEL = 99;

/** XP awarded by how honestly the session was completed. */
export const COMPLETION_BASE: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 5,
  2: 20,
  3: 40,
  4: 60,
  5: 80,
};

/** Bonus for putting a real number on effort. RPE >= 8 means it was hard. */
export const HARD_EFFORT_BONUS = 10;
/** Bonus for reporting clean reps (avg formQuality x 3, max 15). */
export const FORM_BONUS_PER_POINT = 3;
/** Boss battles (first pull-up, first 30s L-sit...) pay once. */
export const BOSS_BATTLE_BONUS = 150;
export const MAX_SESSION_XP = 200;
export const MAX_STREAK_DAYS = 30;

/**
 * Cumulative XP needed to *reach* a level. Level 1 starts at 0.
 * Level 10 = 3,375 · Level 20 = 11,875 · Level 40 = 44,850
 */
export function totalXpForLevel(level: number): number {
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return 150 * (l - 1) + 25 * (l - 1) ** 2;
}

export function levelFromXp(xpTotal: number): number {
  const xp = Math.max(0, Math.floor(xpTotal));
  let level = 1;
  while (level < MAX_LEVEL && totalXpForLevel(level + 1) <= xp) {
    level += 1;
  }
  return level;
}

export interface LevelProgress {
  level: number;
  /** XP earned inside the current level. */
  xpIntoLevel: number;
  /** XP the current level costs in total. */
  xpForNextLevel: number;
  /** 0-100, ready for a progress bar. Levels at MAX_LEVEL report 100. */
  percent: number;
}

export function levelProgress(xpTotal: number): LevelProgress {
  const xp = Math.max(0, Math.floor(xpTotal));
  const level = levelFromXp(xp);
  if (level >= MAX_LEVEL) {
    return { level, xpIntoLevel: 0, xpForNextLevel: 0, percent: 100 };
  }
  const floorXp = totalXpForLevel(level);
  const ceilXp = totalXpForLevel(level + 1);
  const span = ceilXp - floorXp;
  const into = xp - floorXp;
  return {
    level,
    xpIntoLevel: into,
    xpForNextLevel: span,
    percent: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
  };
}

/** Consistency beats intensity: a 30 day streak is worth +25% XP, no more. */
export function streakMultiplier(streakDays: number): number {
  const capped = Math.max(0, Math.min(MAX_STREAK_DAYS, Math.floor(streakDays)));
  return Math.round((1 + (capped / MAX_STREAK_DAYS) * 0.25) * 100) / 100;
}

export function sessionXp(log: SessionLog, streakDays = 0): number {
  const base = COMPLETION_BASE[log.completion] ?? 0;
  const minutes = Math.max(0, Math.min(120, log.actualMinutes ?? log.plannedMinutes));
  const timeBonus = Math.round(minutes * 0.5);
  const hardEffort = log.sets.some((s) => (s.rpe ?? 0) >= 8) ? HARD_EFFORT_BONUS : 0;

  const formScores = log.sets
    .map((s) => s.formQuality)
    .filter((q): q is 1 | 2 | 3 | 4 | 5 => typeof q === "number");
  const formAvg = formScores.length
    ? formScores.reduce<number>((a, b) => a + b, 0) / formScores.length
    : 0;
  const formBonus = Math.round(formAvg * FORM_BONUS_PER_POINT);

  const raw = (base + timeBonus + hardEffort + formBonus) * streakMultiplier(streakDays);
  return Math.max(0, Math.min(MAX_SESSION_XP, Math.round(raw)));
}

export function questXp(xpReward: number, options: { isBoss?: boolean; streakDays?: number } = {}): number {
  const base = Math.max(0, xpReward) + (options.isBoss ? BOSS_BATTLE_BONUS : 0);
  return Math.round(base * streakMultiplier(options.streakDays ?? 0));
}
