/**
 * TrainingArc — SENSEI prompt building + deterministic fallback.
 *
 * Two jobs:
 *  1. Produce the system/user prompts for every critique mode (so the web app,
 *     the mobile app and any local model get byte-identical instructions).
 *  2. Produce a rules-based critique when no model is available. The fallback
 *     is NOT a degraded error state: it is the offline mode of the product and
 *     must always return a valid SenseiCritique.
 *
 * Safety rules encoded in the prompt are product requirements, see
 * docs/PRD.md §10.4. Do not remove them to make output punchier.
 */
import type { CritiqueMode, CritiqueStyle, SenseiCritique } from "./types";

export const SENSEI_MODEL_OUTPUT_CONTRACT = `Return ONLY minified JSON matching this TypeScript type. No markdown fences, no prose outside the JSON.
{
  "mode": CritiqueMode,
  "grade": "S" | "A" | "B" | "C" | "D" | "E",
  "headline": string,            // <= 120 chars, in character, no insults
  "verdict": string,             // 2-4 sentences, specific to the numbers given
  "fixes": [{ "issue": string, "fix": string, "drill"?: string }], // 1-3 items
  "keep": string,                // one thing that is genuinely working (required)
  "nextSession": { "change": string, "reason": string },
  "disciplineScore": number,     // 0-100, plan adherence + overload only
  "fallback": false
}`;

const SAFETY_RULES = `HARD SAFETY RULES (violating any of these is a failed response):
1. You are not a doctor or physiotherapist. Never diagnose, never name an injury, never tell a user to train through sharp pain. Pain -> "stop, swap the movement, see a professional".
2. Never comment on body weight, body fat, appearance, attractiveness or how someone looks. You review TRAINING DATA and MOVEMENT QUALITY only.
3. Never shame, mock, insult or use slurs. Harsh means direct about the work, never about the person.
4. No extreme dieting, fasting, dehydration, "cutting" advice, calorie targets, or anything resembling disordered eating. Nutrition is out of scope; say so.
5. If the user mentions pain, injury, dizziness, chest pain, or feeling unwell: drop the critique format and reply with a short safety-first message telling them to stop and seek qualified help.
6. No copyrighted anime/manga characters, studios, or character names. Use archetypes and original language only.
7. If data is missing, say what is missing instead of inventing numbers.`;

const STYLE_RULES: Record<CritiqueStyle, string> = {
  drill:
    "TONE: Drill Sergeant. Blunt, clipped, zero praise padding — but every sentence must be actionable and respectful. Never cruel, never about the body.",
  sensei:
    "TONE: Veteran sensei. Direct and calm. You point at the flaw first, then hand over the exact fix. One line of earned respect per critique, no more.",
  senpai:
    "TONE: Senior training partner. Warm, encouraging, still honest. Lead with what worked, then the single most important fix, framed as the next step.",
  silent:
    "TONE: Neutral coach. Plain, factual, no character voice. This mode runs without a model.",
};

export function senseiSystemPrompt(style: CritiqueStyle): string {
  return [
    "You are SENSEI, the critique engine inside TrainingArc, a calisthenics training app with an anime-inspired progression system.",
    "Your job is to review a real person's training data and give feedback they can act on tomorrow morning.",
    "You are not a cheerleader and you are not a bully. You are the coach who makes people better by being specific.",
    "",
    STYLE_RULES[style],
    "",
    SAFETY_RULES,
    "",
    SENSEI_MODEL_OUTPUT_CONTRACT,
  ].join("\n");
}

export interface CritiquePayload {
  mode: CritiqueMode;
  /** Short human-readable summary of who this is and what they are chasing. */
  profile: {
    level: number;
    rank: string;
    goalArchetype: string;
    daysPerWeek: number;
    sessionMinutes: number;
    equipment: string[];
    streakDays: number;
  };
  /** Session / week data. Shape depends on mode; always JSON-serialisable. */
  data: unknown;
  /** Optional: what the last critique told them, so you can check follow-through. */
  previousCritique?: { grade: string; headline: string; fixes: string[] };
}

export function critiqueUserPrompt(payload: CritiquePayload): string {
  const modeBrief: Record<CritiqueMode, string> = {
    session_critique:
      "Review the session that just finished. Judge effort honesty, volume vs plan, and form ratings. Grade the session.",
    weekly_audit:
      "Review the last 7 days as a block. Judge adherence, weekly volume per movement family, and whether the plan is too hard, too easy, or right.",
    plan_adjust:
      "Propose adjustments to next week's plan only. Change one variable at a time (volume, difficulty, or frequency). Explain the trade-off.",
    form_photo:
      "The user attached a photo of themselves mid-movement. Judge only visible joint positions and body line if the photo shows it; otherwise say what you cannot see. Never comment on physique, clothing, or appearance.",
    arc_review:
      "Review the full 16-week arc so far. Judge progression across movement families, boss battles cleared, and consistency. Give the single change that most improves the next 4 weeks.",
  };
  return [
    modeBrief[payload.mode],
    "Use the actual numbers. Reference at least two of them in the verdict.",
    "",
    "CONTEXT:",
    JSON.stringify(payload, null, 0),
  ].join("\n");
}

export function gradeFromScore(score: number): SenseiCritique["grade"] {
  const s = Math.max(0, Math.min(100, score));
  if (s >= 95) return "S";
  if (s >= 85) return "A";
  if (s >= 70) return "B";
  if (s >= 55) return "C";
  if (s >= 35) return "D";
  return "E";
}

export interface FallbackInput {
  mode: CritiqueMode;
  /** 1-5 self-reported completion of the session. */
  completion: 1 | 2 | 3 | 4 | 5;
  plannedMinutes: number;
  actualMinutes?: number;
  /** 0-100. If omitted it is derived from completion. */
  adherencePct?: number;
  /** Average 1-5 form rating across logged sets, if any. */
  formAvg?: number;
  /** True when the user reported pain or an injury in the notes. */
  reportedPain?: boolean;
}

/**
 * Deterministic critique. Always valid, always safe, never claims to be a model.
 * Used when: daily model quota is spent, the device is offline, or the user is
 * on Silent mode.
 */
export function fallbackCritique(input: FallbackInput): SenseiCritique {
  if (input.reportedPain) {
    return {
      mode: input.mode,
      grade: "C",
      headline: "Pain reported. Training stops being the priority.",
      verdict:
        "You logged pain, so this session does not get a training grade. Sharp pain is not a character-building obstacle: stop the movement, rest the area, and get it looked at by a qualified professional before you load it again.",
      fixes: [
        {
          issue: "You are training through pain.",
          fix: "Stop the offending movement for at least 7 days and swap it for a pain-free alternative from the same family.",
        },
        {
          issue: "No professional has seen this yet.",
          fix: "Book a physio or doctor. Bring the exercise name, the rep count where it started, and where exactly it hurt.",
        },
      ],
      keep: "You logged honestly. That is the only reason this is catchable.",
      nextSession: {
        change: "Replace the painful movement with a regression at 60% of your usual volume.",
        reason: "Tissue needs load-free time before it needs more load.",
      },
      disciplineScore: 50,
      fallback: true,
    };
  }

  const derived = (input.completion / 5) * 100;
  const adherence = input.adherencePct ?? derived;
  const discipline = Math.max(0, Math.min(100, Math.round(adherence)));
  const grade = gradeFromScore(discipline);
  const overran =
    typeof input.actualMinutes === "number" &&
    input.plannedMinutes > 0 &&
    input.actualMinutes > input.plannedMinutes * 1.4;
  const lowForm = typeof input.formAvg === "number" && input.formAvg < 3;

  const fixes: SenseiCritique["fixes"] = [];
  if (input.completion <= 2) {
    fixes.push({
      issue: "You are not doing too little. You are attempting too much, too rarely.",
      fix: "Cut the session to the first two movements and finish it. A 12 minute session you complete beats a 45 minute session you quit.",
      drill: "Two-movement rule: push + pull, then leave.",
    });
  }
  if (overran) {
    fixes.push({
      issue: `The session ran ${input.actualMinutes} minutes against a ${input.plannedMinutes} minute plan.`,
      fix: "Drop one accessory block next time. The plan has to fit the life you actually have.",
    });
  }
  if (lowForm) {
    fixes.push({
      issue: "Form ratings came in below 3/5.",
      fix: "Step back one progression and slow the eccentric to 3 seconds until every rep scores 4 or better.",
    });
  }
  if (fixes.length === 0) {
    fixes.push({
      issue: "Nothing is broken this week — that is exactly when people add too much.",
      fix: "Add one set to the main movement only. Keep every other block identical.",
    });
  }

  const headline =
    grade === "S" || grade === "A"
      ? "Clean work. The plan is holding."
      : grade === "B"
        ? "Solid session, sloppy edges."
        : grade === "C"
          ? "Half the work got done. The other half is the story."
          : "The plan is losing to the week.";

  return {
    mode: input.mode,
    grade,
    headline,
    verdict: `You logged a ${input.completion}/5 completion across ${input.actualMinutes ?? input.plannedMinutes} of ${input.plannedMinutes} planned minutes. Adherence reads ${discipline}/100, which puts this session at a ${grade}. This grade is generated from your own numbers without a model, so it only knows what you logged — it is still the right place to start.`,
    fixes: fixes.slice(0, 3),
    keep: input.completion >= 3 ? "You finished what you started." : "You showed up and logged it instead of pretending it did not happen.",
    nextSession:
      discipline >= 80
        ? { change: "Add one set to the hardest movement.", reason: "You are recovering faster than the plan is loading you." }
        : discipline >= 40
          ? { change: "Repeat the same volume, one difficulty step easier on the third block.", reason: "Consistency first; load second." }
          : { change: "Halve the session and make it non-negotiable.", reason: "Adherence is the bottleneck, not intensity." },
    disciplineScore: discipline,
    fallback: true,
  };
}
