/**
 * Task #43 — RSS source whitelist for the Weekly Royal Briefing real-world
 * overlay.
 *
 * Hardcoded so the publisher list is reviewable in PRs. Anything fetched
 * from outside this list is rejected before AI rewriting. The source pool
 * is intentionally small + nonpartisan + US-anchored: federalreserve.gov
 * for monetary policy, bls.gov for inflation/employment macro data,
 * sec.gov for securities/markets. All three publish openly, are not
 * paywalled, and don't run editorials inside their press feeds.
 *
 * Why explicit per-condition mapping (rather than letting the AI freely
 * pick from a wider pool): keeping the source narrow makes the off-the-shelf
 * post-AI lint easy + makes the publisher byline easy to surface
 * accurately. The game client never displays the source byline as
 * editorial copy; only the domain is shown.
 */
export interface RssSource {
  /** Hostname surfaced to the game client + telemetry. */
  domain: string;
  /** Feed URL fetched server-side. */
  url: string;
  /** Human label for the runbook. */
  label: string;
}

/**
 * Sources grouped by EconomicConditionId. The fetcher tries them in order
 * and picks the freshest item that lexically mentions the theme's most
 * salient keyword (else falls back to the freshest item overall).
 */
/**
 * Keys are the seven `EconomicConditionId` values in
 * `artifacts/gamifinancial/src/data/economicConditions.ts`. Every condition
 * the client can resolve MUST appear here, otherwise the Monday fetcher will
 * silently skip that week.
 *
 * Sources reviewed against the Task #43 brief (BLS / Fed / EIA / SEC). AP +
 * Reuters were intentionally excluded: the post-AI lint already bans
 * publisher names by string, so any commercial wire would self-veto on
 * byline leakage. Public-sector feeds are the safer pool.
 */
const BLS_CPI: RssSource = {
  domain: "bls.gov",
  url: "https://www.bls.gov/feed/news_release/cpi.rss",
  label: "BLS — Consumer Price Index",
};
const BLS_PPI: RssSource = {
  domain: "bls.gov",
  url: "https://www.bls.gov/feed/news_release/ppi.rss",
  label: "BLS — Producer Price Index",
};
const BLS_EMP: RssSource = {
  domain: "bls.gov",
  url: "https://www.bls.gov/feed/news_release/empsit.rss",
  label: "BLS — Employment Situation",
};
const FED_MON: RssSource = {
  domain: "federalreserve.gov",
  url: "https://www.federalreserve.gov/feeds/press_monetary.xml",
  label: "Federal Reserve — Monetary Policy",
};
const SEC_PR: RssSource = {
  domain: "sec.gov",
  url: "https://www.sec.gov/news/pressreleases.rss",
  label: "SEC — Press Releases",
};
const EIA_TODAY: RssSource = {
  domain: "eia.gov",
  url: "https://www.eia.gov/rss/todayinenergy.xml",
  label: "EIA — Today in Energy",
};

export const SOURCES_BY_CONDITION: Record<string, readonly RssSource[]> = {
  boom: [BLS_EMP, FED_MON],
  recession: [BLS_EMP, FED_MON],
  "rate-hike": [FED_MON, BLS_CPI],
  inflation: [BLS_CPI, BLS_PPI, EIA_TODAY],
  "tech-surge": [SEC_PR, FED_MON],
  "trade-shock": [BLS_PPI, EIA_TODAY, SEC_PR],
  "quiet-quarter": [FED_MON, BLS_EMP],
};

/** Whitelist used by the post-AI lint to bound which domains are legal. */
export const ALL_ALLOWED_DOMAINS: readonly string[] = Array.from(
  new Set(
    Object.values(SOURCES_BY_CONDITION).flatMap((list) =>
      list.map((s) => s.domain),
    ),
  ),
);

export function isAllowedDomain(domain: string): boolean {
  return ALL_ALLOWED_DOMAINS.includes(domain);
}
