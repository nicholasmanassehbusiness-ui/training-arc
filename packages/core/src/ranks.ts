/**
 * TrainingArc — rank ladder.
 *
 * Rank is derived from level (never stored on its own) so the ladder can be
 * rebalanced without a data migration. All names are original: no anime
 * character, studio or franchise names appear anywhere in this app.
 */
import type { Rank, RankInfo } from "./types";
import { levelFromXp } from "./xp";

export const RANKS: RankInfo[] = [
  {
    rank: "E",
    minLevel: 1,
    title: "Blank Slate",
    blurb: "Everyone starts here. The only thing that matters now is showing up twice.",
  },
  {
    rank: "D",
    minLevel: 5,
    title: "Initiate",
    blurb: "You have a habit forming. It is still fragile. Protect it.",
  },
  {
    rank: "C",
    minLevel: 10,
    title: "Steady Hand",
    blurb: "Control arrives before strength. Your reps are starting to look intentional.",
  },
  {
    rank: "B",
    minLevel: 20,
    title: "Iron Regular",
    blurb: "You are no longer the person who starts things. You finish them.",
  },
  {
    rank: "A",
    minLevel: 35,
    title: "Arc Veteran",
    blurb: "Skills that used to look impossible are now warm-ups.",
  },
  {
    rank: "S",
    minLevel: 55,
    title: "Peak Form",
    blurb: "Strength, skill and consistency in the same body. Rare air.",
  },
  {
    rank: "SS",
    minLevel: 80,
    title: "Protagonist",
    blurb: "The training arc is the story now. You are the benchmark others chase.",
  },
];

export function rankForLevel(level: number): RankInfo {
  const l = Math.max(1, Math.floor(level));
  let current = RANKS[0]!;
  for (const r of RANKS) {
    if (l >= r.minLevel) current = r;
  }
  return current;
}

export function rankForXp(xpTotal: number): RankInfo {
  return rankForLevel(levelFromXp(xpTotal));
}

export function nextRank(rank: Rank): RankInfo | null {
  const index = RANKS.findIndex((r) => r.rank === rank);
  if (index < 0 || index === RANKS.length - 1) return null;
  return RANKS[index + 1] ?? null;
}

export interface RankProgress {
  current: RankInfo;
  next: RankInfo | null;
  /** How far through the current rank band, 0-100. Top rank always 100. */
  percent: number;
  levelsToNext: number;
}

export function rankProgress(level: number): RankProgress {
  const current = rankForLevel(level);
  const next = nextRank(current.rank);
  if (!next) {
    return { current, next: null, percent: 100, levelsToNext: 0 };
  }
  const span = next.minLevel - current.minLevel;
  const into = Math.max(0, level - current.minLevel);
  return {
    current,
    next,
    percent: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
    levelsToNext: Math.max(0, next.minLevel - level),
  };
}
