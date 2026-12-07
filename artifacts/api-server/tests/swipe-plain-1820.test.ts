import { test } from "node:test";
import assert from "node:assert/strict";
import { SWIPE_EVENTS } from "../../gamifinancial/src/data/swipeEvents";
import { PLAIN_1820 } from "../../gamifinancial/src/data/swipePlain1820";
import { adaptSwipeForAgeBand } from "../../gamifinancial/src/services/decisionOutcomeEngine";
import { SWIPE_CHOICE_LABEL_MAX_WORDS, SWIPE_PROMPT_MAX_CHARS } from "../../gamifinancial/src/config/designRules";

const JARGON = /discretionary|CPI|capex|CAC|net-30|liquid|nascent|annualize|institutionali[sz]e|MVP|variable spend|reserves|equities|un-collectible/i;

test("revision 19: all 29 Main Story cards have plain 18–20 text within the design limits", () => {
  assert.equal(SWIPE_EVENTS.length, 29);
  for (const e of SWIPE_EVENTS) {
    assert.ok(PLAIN_1820[e.id], `missing plain text for ${e.id}`);
    const a = adaptSwipeForAgeBand(e, "18-20");
    assert.equal(a.cardText, PLAIN_1820[e.id].cardText);
    assert.equal(a.shortLesson, PLAIN_1820[e.id].shortLesson);
    assert.ok(a.cardText.length <= SWIPE_PROMPT_MAX_CHARS, `${e.id}: ${a.cardText.length} chars`);
    for (const l of [a.leftLabel, a.rightLabel])
      assert.ok(l.split(/\s+/).length <= SWIPE_CHOICE_LABEL_MAX_WORDS, `${e.id}: label "${l}"`);
    assert.doesNotMatch(`${a.cardText} ${a.shortLesson} ${a.leftLabel} ${a.rightLabel}`, JARGON, e.id);
    // Outcomes are unchanged by the rewrite.
    assert.deepEqual(a.leftOutcome, e.leftOutcome);
    assert.deepEqual(a.rightOutcome, e.rightOutcome);
  }
});

test("revision 19: other age bands keep their own labels", () => {
  const e = SWIPE_EVENTS.find((x) => x.id === "swipe-school-allowance-cut")!;
  assert.equal(adaptSwipeForAgeBand(e, "10-13").leftLabel, "Skip snacks");
  assert.equal(adaptSwipeForAgeBand(e, "18-20").leftLabel, "Cut back");
});
