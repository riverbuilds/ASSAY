# PSI audit ID mapping

Researched against live PageSpeed Insights v5 API responses (`category=performance` only, the same request the app makes) on 2026-07-29. Lighthouse has moved most of the classic "opportunity" audits to a differently-shaped "Insights" system. The audit names commonly referenced in older Lighthouse documentation mostly no longer exist in the live API.

| Old / commonly-documented audit | Current audit ID | Notes |
|---|---|---|
| `modern-image-formats` | `image-delivery-insight` | Combined into one audit |
| `uses-optimized-images` | `image-delivery-insight` | Same audit as above |
| `uses-responsive-images` | `image-delivery-insight` | Confirmed via `subItems[].reason` text: "This image file is larger than it needs to be ... Use responsive images ..." — fully subsumed, not a gap |
| `render-blocking-resources` | `render-blocking-insight` | |
| `uses-text-compression` | `document-latency-insight` | Different shape: a `checklist` (`{serverResponseIsFast, noRedirects, usesCompression}` booleans), not a per-asset byte-savings list |
| `duplicated-javascript` | `duplicated-javascript-insight` | |
| `legacy-javascript` | `legacy-javascript-insight` | |
| `font-display` | `font-display-insight` | |
| `third-party-summary` | `third-parties-insight` | Better than the old audit for our purposes — pre-grouped by entity with a `subItems` list of per-URL `transferSize` |
| `efficient-animated-content` | *(no replacement found)* | Confirmed gap — checked the full audit list from two real responses (lean + heavy site), nothing animated-content-related exists in the current taxonomy. Noted honestly on the methodology page rather than silently dropped. |
| `unused-javascript`, `unused-css-rules` | unchanged | Still classic-shaped audits |

## `details.type` varies by audit — the extractor must handle each

- `table` — a flat `items[]` array (most insights: image-delivery, render-blocking, legacy-javascript, duplicated-javascript, font-display, third-parties)
- `checklist` — a dict of named booleans (`document-latency-insight`)
- `network-tree` — nested dependency chains (`network-dependency-tree-insight`) — not extracted yet; the chain-based shape doesn't map cleanly onto a flat per-asset finding and is lower-value for remediation recommendations than the other insights. Revisit if a systemic critical-path finding becomes worth building.

## Everything here is enrichment, not load-bearing

`lib/measurement/waterfall.ts`'s `extractWaterfall()` treats every field in this document as optional — if PSI reshapes or drops any of these audits in the future, the corresponding array comes back empty rather than throwing. Only `total-byte-weight`, the performance score, and the classic opportunity audits (parsed in `pagespeed.ts` directly) are treated as required for the pipeline to produce a result at all.
