import type { StatKey } from "./kingdomStats";

// Post-pilot revision 3 (November 26, 2026): a one-minute "How to play" guide.
// Written after a play-through found too many mechanics at once, an unclear Mood
// score, and confusion between money in a story (coins) and kingdom scores (0–100).
// Plain words only; each line says what the score is and what moves it.

export const STAT_EXPLAINERS: Record<StatKey, string> = {
  health: "Overall strength of your kingdom.",
  cash: "Money ready to use now. Spending lowers it; earning raises it.",
  savings: "Your safety cushion for surprises. Saving raises it; using it in an emergency lowers it.",
  debt: "What your kingdom owes. Borrowing raises it, and it only goes down when you repay. Having cash does not cancel it.",
  investment: "Long-term assets that can grow, but can also drop.",
  business: "Income from a side hustle or business.",
  risk: "How badly a surprise would hurt. Borrowing and thin savings raise it; a safety net lowers it.",
  mood: "How happy your citizens feel. Fun and treats raise it; stress and money trouble lower it. Keep it healthy, but a mood boost paid for with debt is a bad trade.",
  opportunity: "How ready you are to grab good chances when they come.",
};

export const GUIDE_SEEN_KEY = "gamifynancial.howToPlaySeen.v1";

export function guideSeen(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_SEEN_KEY) === "1";
  } catch {
    return true; // storage blocked: never trap the player in the guide
  }
}

export function markGuideSeen(): void {
  try {
    window.localStorage.setItem(GUIDE_SEEN_KEY, "1");
  } catch {
    /* ignore */
  }
}
