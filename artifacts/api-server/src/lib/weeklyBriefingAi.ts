/**
 * Task #43 — call Anthropic to rewrite a real-world headline into a
 * medieval-framing, 3-age-band Royal Briefing headline.
 *
 * The model is constrained to a strict JSON schema response. We validate
 * the JSON shape before handing off to the post-AI lint. On parse or
 * schema failure the caller retries once with a stricter system prompt
 * before giving up (handled in the fetcher script).
 *
 * IMPORTANT: the AI never sees the publisher name — only the headline
 * text and the synthetic theme metadata. This keeps publisher names
 * out of the rewrite by construction.
 */
import { z } from "zod/v4";
import { getAnthropicClient, REWRITE_MODEL } from "./anthropic";

const AgeBandHeadlineSchema = z.object({
  "10-13": z.string().min(1).max(160),
  "14-17": z.string().min(1).max(160),
  "18-20": z.string().min(1).max(160),
});

export type AiHeadlines = z.infer<typeof AgeBandHeadlineSchema>;

export interface RewriteInput {
  themeName: string;
  conditionId: string;
  amplifierLabel: string;
  rssTitle: string;
  /** Optional 1-2 sentence snippet (NOT the publisher byline). */
  rssSnippet?: string;
}

export interface RewriteResult {
  headlines: AiHeadlines;
  /** Raw model text, kept for the audit column. */
  raw: string;
}

const SYSTEM_PROMPT = `You are the Royal Newspaper Editor for an educational finance game aimed at ages 10–20.

Your only job is to rewrite a single real-world economic news headline as a
"Royal Briefing" headline in a medieval kingdom-finance setting.

HARD RULES (every violation invalidates the response):
- Output a SINGLE valid JSON object matching: { "10-13": string, "14-17": string, "18-20": string }
- Each headline 6–14 words, ≤ 140 characters.
- Three age bands MUST use different wording (vocabulary adapts: simple → moderate → analytical).
- No publisher names ("Reuters", "Bloomberg", "AP", etc.) — never quote or mention any outlet.
- No URLs, no email addresses, no @handles.
- No proper names of living people or political parties.
- No tier words: rare, epic, legendary, mythic, exotic.
- No violence, war, weapons, partisan politics, illness, death.
- Frame the story as kingdom-level economics: festivals, harvests, granaries,
  market stalls, royal mint, banking house, merchants, etc.
- Stay non-partisan and non-political. Describe an economic CONDITION; do not
  attribute blame.
- No emoji. No exclamation marks. No ALL-CAPS words.`;

function buildUserPrompt(i: RewriteInput): string {
  return [
    `Theme this week: ${i.themeName}`,
    `Underlying economic condition: ${i.conditionId}`,
    `Kingdom amplifier this week (do not quote verbatim — for vibe only): ${i.amplifierLabel}`,
    ``,
    `Real-world headline to reinterpret as a Royal Briefing:`,
    `"""`,
    i.rssTitle.trim(),
    `"""`,
    i.rssSnippet
      ? `\nShort context (optional):\n"""\n${i.rssSnippet.trim().slice(0, 400)}\n"""`
      : "",
    ``,
    `Return ONLY the JSON object. No prose, no preamble, no markdown fences.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Extract the first JSON object from a string (tolerant of ```json fences). */
function extractJson(raw: string): string | null {
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) return fenceMatch[1].trim();
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) return null;
  return raw.slice(first, last + 1);
}

export async function rewriteHeadline(
  input: RewriteInput,
  opts: { strict?: boolean } = {},
): Promise<RewriteResult> {
  const client = getAnthropicClient();
  const systemPrompt = opts.strict
    ? `${SYSTEM_PROMPT}\n\nIMPORTANT: previous attempt failed validation. Output ONLY raw JSON, no markdown.`
    : SYSTEM_PROMPT;
  const message = await client.messages.create({
    model: REWRITE_MODEL,
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: "user", content: buildUserPrompt(input) }],
  });
  const textBlocks = message.content
    .filter((b): b is Extract<typeof b, { type: "text" }> => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  const json = extractJson(textBlocks);
  if (!json) {
    throw new Error("AI response did not contain a JSON object");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (cause) {
    throw new Error(`AI response was not valid JSON: ${String(cause)}`);
  }
  const result = AgeBandHeadlineSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`AI response failed schema: ${result.error.message}`);
  }
  return { headlines: result.data, raw: textBlocks };
}
