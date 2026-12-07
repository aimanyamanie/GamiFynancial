/**
 * Phase 4 — Demo route (`/demo/phase-4`).
 *
 * Bypasses GameProvider so it can never touch the player's persisted save.
 * Renders trigger buttons that show each of the three reveal overlays in
 * isolation, plus a small Wardrobe-render preview to confirm equipped
 * cosmetic visuals.
 */
import { useState } from "react";
import { ADVISOR_CARDS, pickAdvisorForPack } from "../data/advisors";
import { COSMETIC_ITEMS, pickCosmeticForChest } from "../data/cosmetics";
import {
  ECONOMIC_CONDITIONS,
  pickHeadline,
  CONDITION_DURATION_CARDS,
} from "../data/economicConditions";
import { AdvisorPackReveal } from "../components/AdvisorPackReveal";
import { NewsScrollReveal } from "../components/NewsScrollReveal";
import { CosmeticChestReveal } from "../components/CosmeticChestReveal";
import { AGE_BANDS } from "../data/avatars";
import type { AgeBand } from "../data/avatars";

export function Phase4DemoScreen() {
  const [ageBand, setAgeBand] = useState<AgeBand>("14-17");
  const [ownedAdvisors, setOwnedAdvisors] = useState<string[]>([]);
  const [ownedCosmetics, setOwnedCosmetics] = useState<string[]>([]);
  const [reveal, setReveal] = useState<
    | { kind: "advisor"; advisorId: string; isDuplicate: boolean; count: number }
    | { kind: "cosmetic"; itemId: string; isDuplicate: boolean; count: number }
    | { kind: "news"; conditionId: string; headline: string }
    | null
  >(null);

  const triggerAdvisor = () => {
    const card = pickAdvisorForPack(ownedAdvisors);
    const isDup = ownedAdvisors.includes(card.id);
    if (!isDup) setOwnedAdvisors((prev) => [...prev, card.id]);
    setReveal({
      kind: "advisor",
      advisorId: card.id,
      isDuplicate: isDup,
      count: isDup ? ownedAdvisors.length : ownedAdvisors.length + 1,
    });
  };
  const triggerCosmetic = () => {
    const item = pickCosmeticForChest(ownedCosmetics);
    const isDup = ownedCosmetics.includes(item.id);
    if (!isDup) setOwnedCosmetics((prev) => [...prev, item.id]);
    setReveal({
      kind: "cosmetic",
      itemId: item.id,
      isDuplicate: isDup,
      count: isDup ? ownedCosmetics.length : ownedCosmetics.length + 1,
    });
  };
  const triggerNews = () => {
    const cond = ECONOMIC_CONDITIONS[Math.floor(Math.random() * ECONOMIC_CONDITIONS.length)];
    const headline = pickHeadline(cond.id, ageBand);
    setReveal({ kind: "news", conditionId: cond.id, headline });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 text-white p-4">
      <div className="max-w-md mx-auto space-y-4 pb-safe">
        <div className="text-center pt-2">
          <h1 className="text-2xl font-black">Phase 4 — Reward Systems</h1>
          <p className="text-purple-300 text-xs mt-1">
            Demo route. Bypasses GameProvider. Save data untouched.
          </p>
        </div>

        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <div className="text-[10px] uppercase tracking-wider font-black text-purple-200 mb-2">
            Age Band
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {AGE_BANDS.map((b) => (
              <button
                key={b.id}
                onClick={() => setAgeBand(b.id as AgeBand)}
                className={`rounded-lg px-2 py-1.5 text-xs font-bold border transition-colors ${
                  ageBand === b.id
                    ? "bg-white/15 border-white/30 text-white"
                    : "bg-white/5 border-white/10 text-purple-200"
                }`}
              >
                <span aria-hidden className="mr-1">{b.modeIcon}</span>
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <button
            onClick={triggerAdvisor}
            className="rounded-2xl px-4 py-4 bg-gradient-to-br from-amber-500/20 to-yellow-500/20 border border-amber-300/30 text-left active:opacity-80"
          >
            <div className="text-amber-200 text-[10px] uppercase tracking-wider font-black">
              Reward 1 — Advisor Pack
            </div>
            <div className="text-white text-base font-black mt-0.5">Open an advisor pack</div>
            <div className="text-amber-100 text-[11px] mt-0.5">
              ({ownedAdvisors.length}/{ADVISOR_CARDS.length} collected — duplicates → 25 coins)
            </div>
          </button>

          <button
            onClick={triggerNews}
            className="rounded-2xl px-4 py-4 bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-300/30 text-left active:opacity-80"
          >
            <div className="text-yellow-200 text-[10px] uppercase tracking-wider font-black">
              Reward 2 — News Scroll
            </div>
            <div className="text-white text-base font-black mt-0.5">Unfurl a news scroll</div>
            <div className="text-yellow-100 text-[11px] mt-0.5">
              Biases the next {CONDITION_DURATION_CARDS} swipe outcomes (small ±2 nudge).
            </div>
          </button>

          <button
            onClick={triggerCosmetic}
            className="rounded-2xl px-4 py-4 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-300/30 text-left active:opacity-80"
          >
            <div className="text-emerald-200 text-[10px] uppercase tracking-wider font-black">
              Reward 3 — Cosmetic Chest
            </div>
            <div className="text-white text-base font-black mt-0.5">Open a cosmetic chest</div>
            <div className="text-emerald-100 text-[11px] mt-0.5">
              ({ownedCosmetics.length}/{COSMETIC_ITEMS.length} collected — purely visual)
            </div>
          </button>
        </div>

        <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-[11px] text-purple-200 leading-relaxed">
          <div className="font-black text-white mb-1">Hard rules in effect</div>
          <ul className="list-disc list-inside space-y-0.5">
            <li>Reveals capped at 2.0s.</li>
            <li>No tier language anywhere ("rare/epic/legendary" is a lint error).</li>
            <li>Duplicate guaranteed minimum shown before opening.</li>
            <li>Advisor buffs capped at ±3%; combos clamped to same ceiling.</li>
          </ul>
        </div>
      </div>

      {reveal?.kind === "advisor" && (
        <AdvisorPackReveal
          award={ADVISOR_CARDS.find((a) => a.id === reveal.advisorId)!}
          isDuplicate={reveal.isDuplicate}
          ageBand={ageBand}
          ownedCount={reveal.count}
          onClose={() => setReveal(null)}
        />
      )}
      {reveal?.kind === "news" && (
        <NewsScrollReveal
          condition={ECONOMIC_CONDITIONS.find((c) => c.id === reveal.conditionId)!}
          headline={reveal.headline}
          biasedCardCount={CONDITION_DURATION_CARDS}
          onClose={() => setReveal(null)}
        />
      )}
      {reveal?.kind === "cosmetic" && (
        <CosmeticChestReveal
          item={COSMETIC_ITEMS.find((c) => c.id === reveal.itemId)!}
          isDuplicate={reveal.isDuplicate}
          ownedCount={reveal.count}
          onClose={() => setReveal(null)}
        />
      )}
    </div>
  );
}
