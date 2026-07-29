# AI usage

Kept current as the project is built — not reconstructed at submission time.

## Where AI is used in the product

**Today (pre-remediation-engine):** a single Gemini call (`gemini-flash-lite-latest`, `lib/ai/synthesis.ts`) takes the measured page weight, CO2 figure, green-hosting status, benchmark comparison, and PageSpeed Insights' own ranked opportunity list, and produces a short plain-language summary plus a prioritized recommendation list. The prompt is in `lib/ai/prompts/synthesis.ts`.

**Being built now (the remediation engine, Tier 1 of the hackathon rebuild):** a richer pass that reads a deterministic pre-analysis of the full resource waterfall (every asset's URL, type, size, and compression status; first-party/third-party split; render-blocking status) and returns structured, per-asset remediation recommendations — category, severity, effort, an estimated size-reduction ratio, and a plain-language explanation. This will replace the synthesis pass above.

**The non-negotiable rule governing both:** the model never produces a number that reaches the user. Page weight, transfer sizes, CO2 figures, and projected savings are all computed in our own code from measured data run through the published Sustainable Web Design model. The model's job is interpretation — reading what's there, deciding what's fixable, estimating a reduction ratio, writing the explanation — never arithmetic that gets displayed as fact. Enforced via:
- Zod schema validation on every LLM response, with reject-and-retry on parse failure (`lib/ai/synthesis.ts` retries once with a stricter system-prompt reminder before surfacing a non-fatal `aiError` to the UI)
- (remediation engine, in progress) validating every recommended asset URL actually exists in the measured waterfall, dropping and logging any that don't
- (remediation engine, in progress) clamping reduction ratios to plausible bounds per category

## Where AI tools were used to build this

This project is being built with Claude Code (Anthropic) as the primary development tool, session by session, with the human author directing scope, reviewing architecture decisions, and making the calls on tradeoffs (e.g. cutting the Tier 3 natural-language query feature, capping the whole-site crawl at 10 pages, setting the Aug 8 decision date on whether the crawl ships at all). Claude Code has written the majority of the implementation code, the Zod schemas, the prompt files, and this document. Verification (type-checking, build checks, live smoke tests against real sites) has been run after each change, not assumed.
