const assert = require("node:assert/strict");
const core = require("../packages/core/dist/index.js");

// XP curve is monotonic and level 1 is free.
assert.equal(core.totalXpForLevel(1), 0);
assert.equal(core.levelFromXp(0), 1);
assert.equal(core.totalXpForLevel(10), 3375);
assert.equal(core.levelFromXp(3375), 10);
assert.equal(core.levelFromXp(3374), 9);

// Progress bar is bounded. 4000 XP is exactly the level 11 floor.
const lp = core.levelProgress(3500);
assert.ok(lp.percent >= 0 && lp.percent <= 100, "progress percent out of range");
assert.equal(lp.level, 10);
assert.equal(core.totalXpForLevel(11), 4000);
assert.equal(core.levelFromXp(4000), 11);
assert.equal(core.levelProgress(999999).percent, 100, "max level must read 100%");

// Ranks map to the documented levels.
assert.equal(core.rankForLevel(1).rank, "E");
assert.equal(core.rankForLevel(10).rank, "C");
assert.equal(core.rankForLevel(35).rank, "A");
assert.equal(core.rankForLevel(80).rank, "SS");
assert.equal(core.rankForLevel(200).rank, "SS", "levels above cap must clamp");
assert.equal(core.nextRank("SS"), null);

// Streak multiplier is capped.
assert.equal(core.streakMultiplier(0), 1);
assert.equal(core.streakMultiplier(30), 1.25);
assert.equal(core.streakMultiplier(365), 1.25);

// Session XP stays inside the documented band.
const session = {
  id: "s1",
  userId: "u1",
  questId: "q1",
  startedAt: new Date().toISOString(),
  plannedMinutes: 30,
  actualMinutes: 32,
  completion: 4,
  sets: [
    { exerciseSlug: "push-up", reps: 20, rpe: 8, formQuality: 4 },
    { exerciseSlug: "pull-up", reps: 6, rpe: 9, formQuality: 3 },
  ],
  xpAwarded: 0,
};
const xp = core.sessionXp(session, 10);
assert.ok(xp > 0 && xp <= 200, `session xp out of range: ${xp}`);
// completion 1 (5 XP) + 32 min at 0.5/min (16 XP) and no sets => 21, no streak.
assert.equal(core.sessionXp({ ...session, completion: 1, sets: [] }, 0), 21);

// Fallback critique is always a valid contract object.
const fc = core.fallbackCritique({ mode: "session_critique", completion: 2, plannedMinutes: 30, actualMinutes: 12 });
for (const key of ["mode", "grade", "headline", "verdict", "fixes", "keep", "nextSession", "disciplineScore", "fallback"]) {
  assert.ok(key in fc, `fallback critique missing ${key}`);
}
assert.equal(fc.fallback, true);
assert.ok(fc.fixes.length >= 1 && fc.fixes.length <= 3);

// Pain path refuses to grade training.
const pain = core.fallbackCritique({ mode: "session_critique", completion: 4, plannedMinutes: 30, reportedPain: true });
assert.match(pain.verdict, /professional/i);
assert.match(pain.verdict, /does not get a training grade/i);

// Prompts carry the safety rules that must never be dropped.
const sys = core.senseiSystemPrompt("sensei");
for (const needle of ["not a doctor", "Never comment on body weight", "No copyrighted"]) {
  assert.ok(sys.includes(needle), `system prompt missing safety rule: ${needle}`);
}
const userPrompt = core.critiqueUserPrompt({
  mode: "weekly_audit",
  profile: { level: 10, rank: "C", goalArchetype: "lean hero", daysPerWeek: 4, sessionMinutes: 30, equipment: ["none"], streakDays: 5 },
  data: { sessions: 3 },
});
assert.ok(userPrompt.includes("adherence"), "weekly brief must mention adherence");
assert.ok(userPrompt.includes('"level":10'), "payload must carry the real profile data");

console.log("core smoke checks passed");
