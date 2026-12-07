import { test } from "node:test";
import assert from "node:assert/strict";
import { AVATARS, AVATAR_START, kingdomStrength, startingStatsFor } from "../../gamifinancial/src/data/avatars";
import { INITIAL_STATS } from "../../gamifinancial/src/data/kingdomStats";

// Revision 15: characters start with different stats, but no one is stronger overall.
test("every character starts with balanced stats: two strengths, two weaknesses, same total", () => {
  const base = kingdomStrength(INITIAL_STATS);
  for (const a of AVATARS) {
    const start = AVATAR_START[a.id];
    assert(start, `starting stats for ${a.id}`);
    assert.equal(start.strong.length, 2);
    assert.equal(start.weak.length, 2);
    const s = startingStatsFor(a.id);
    assert.equal(kingdomStrength(s), base, `${a.id} total`);
    for (const v of Object.values(s)) assert(v >= 0 && v <= 100);
  }
  assert.equal(AVATARS.find((a) => a.id === "wizard")?.name, "Patient Investor");
});
