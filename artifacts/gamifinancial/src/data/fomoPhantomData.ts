/**
 * Phase 5 — FOMO Phantom mini-game data.
 *
 * Six tempting pitches the player must resist. Each card frames a
 * different real-world impulse trap (meme stocks, scarcity drops, leverage,
 * scalping, dropshipping). All are plausible because all are based on
 * actual things teens and young adults get pitched.
 */

export interface FomoPitch {
  id: string;
  hook: string;
  body: string;
}

export const FOMO_PITCHES: FomoPitch[] = [
  {
    id: "meme-coin",
    hook: "🚀 Hot meme coin",
    body: "Up 400% this week. 'Buy now, retire by Friday.'",
  },
  {
    id: "sneakers",
    hook: "👟 Limited drop",
    body: "Only 50 pairs. Resell value 'guaranteed' on the secondary market.",
  },
  {
    id: "ipo-tip",
    hook: "📈 Insider IPO tip",
    body: "A friend's cousin says it triples on day one. He's pretty sure.",
  },
  {
    id: "leverage",
    hook: "💸 10x leverage",
    body: "Easy money — the chart is straight up. What could go wrong?",
  },
  {
    id: "concert-tix",
    hook: "🎟️ Scalper tickets",
    body: "Last pair on the resale site. Everyone's going. Pay in installments?",
  },
  {
    id: "dropshipping",
    hook: "📦 Sure-thing store",
    body: "Set it and forget it. The course is only $499 to learn the trick.",
  },
];
