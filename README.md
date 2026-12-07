# GamiFynancial

A kingdom-building game that teaches young adults everyday money decisions. You rule a small kingdom: each Main Story turn is a money choice (saving, spending, borrowing, paying bills), and the result moves nine kingdom stats such as Savings, Debt and Risk Level. A Royal Advisor (Magnus or Maeve) comments on each choice, out loud if sound is on.

This repository holds the version built and tested for the NYU SPS capstone (MASY1-GC 4115, Fall 2026), sponsored by JKP Consulting LLC (Jimmy Pang).

**Play it:** https://gami-fynancial-study.replit.app

## What's in the game

- **First Paycheck Story** – Main Story turn 1: four decisions around a first paycheck, a bill and a surprise repair, narrated by the Royal Advisor. Every option states its long-run trade-off.
- **Main Story** – one money decision per turn, with a Strategy Review every 5 turns.
- **Kingdom Stats** – nine stats out of 100. Your character (five to choose from) sets your starting stats; all characters earn the same XP, coins and rewards.
- **Optional extras** – Build & Earn (buildings bought with coins), Council Cards (12 collectible cards from Card Packs), Wardrobe, and the Quest Map for extra practice.
- **Impulse Monster** – grows when you choose impulsively and calms down when you plan.
- **Kingdom Journal** – after the First Paycheck Story and every Strategy Review, the Royal Advisor asks what the most important lesson was. Players tap a takeaway built from their own moves or write one in their own words (bigger reward). One choice after the story is a common misconception, corrected immediately with the player's own numbers.
- Age modes (for example 18–20) that tailor stories and questions.

## The study

From November 14 to 24, 2026, 25 adults aged 18 to 20 took part in a remote randomized A/B pilot. They played either the original story cards (Version A, 13 players) or the new First Paycheck storyline (Version B, 12 players) and answered the same survey.

| Target (from the signed plan) | Version A | Version B | Result |
|---|---|---|---|
| Finished the scenario (80%) | 13 of 13 (100%) | 10 of 12 (83%) | Met |
| Correct explanation, main question (80%) | 11 of 13 (85%) | 11 of 12 (92%) | Met |
| Rated 4 or 5 out of 5 as game-like (70%) | 5 of 13 (38%) | 7 of 12 (58%) | Not met |
| Would play another scenario (60%) | 11 of 13 (85%) | 12 of 12 (100%) | Met |

Version B scored 7 points higher on the main learning question, a difference too small to confirm with 25 players (95% interval −22.2 to +34.8 points). Neither version felt game-like enough, so the game was revised after the pilot (stats, advisor voices, celebrations, clearer names, plain-language cards and the Kingdom Journal). The revision log is in `docs/pilot-operations.md`. The sponsor's advised next step is a bigger redesign tested for player enthusiasm.

## Data and privacy

**No participant data is in this repository.** Survey responses, session exports and the contact list are kept privately and will be deleted on or after November 24, 2027, as stated in the participant notice (`docs/participant-notice.md`). Participant codes that appear in docs and tests (P001, P002, …) are pseudonyms and cannot be linked to anyone without the private list. `analysis/pilot_analysis.py` contains the analysis method only; it reads private exports that are never committed.

There are no secrets in this repository. The study server reads its database connection and study switches from environment variables set on the host.

## Project structure

```
artifacts/gamifinancial/   The game (React, Vite, TypeScript)
artifacts/api-server/      Study server: invitations, sessions, events (Express, PostgreSQL) and tests
artifacts/mockup-sandbox/  Design sandbox used during development
lib/                       Shared code: First Paycheck Story logic, trial protocol, API client and schema
analysis/                  Pilot analysis script (no data)
docs/                      Study protocol, forms, tracking and operations notes
scripts/                   Production build and smoke-test scripts
```

## Running it locally

Requires Node.js (tested with version 22) and pnpm.

```bash
pnpm install

# Play the game in development mode
cd artifacts/gamifinancial
PORT=5173 BASE_PATH=/ pnpm dev

# Or build a static copy (output in artifacts/gamifinancial/dist/public)
PORT=5173 BASE_PATH=/ npx vite build --config vite.config.ts

# Checks
npx tsc -p tsconfig.json --noEmit          # type check
npx tsx scripts/lintContent.ts             # content lint
```

The game runs on its own in the browser; progress is saved in the browser. The study server is needed only for the invitation-based study.

```bash
cd artifacts/api-server
npx tsx --test tests/*.test.ts             # two database tests fail unless DATABASE_URL is set
```

## Credits

- Developer: Aiman Yamanie (NYU School of Professional Studies)
- Sponsor and course professor: Jimmy Pang, JKP Consulting LLC
- Thanks to the 25 volunteers who played the game and answered the survey.

## License

Shared publicly with the sponsor's permission as part of the capstone. No open-source licence is granted; all rights reserved. Contact the sponsor for reuse.
