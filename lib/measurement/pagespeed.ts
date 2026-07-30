import { pageSpeedResponseSchema } from "./schemas";
import { extractWaterfall, WaterfallData } from "./waterfall";

export interface OptimizationOpportunity {
  id: string;
  title: string;
  description: string;
  overallSavingsBytes: number;
}

export interface PageSpeedResult {
  totalByteWeight: number;
  performanceScore: number | null;
  opportunities: OptimizationOpportunity[];
  waterfall: WaterfallData;
}

// Vercel will kill the whole function at app/api/audit/route.ts's
// maxDuration regardless of what we do — a mid-stream platform kill can't
// be turned into a clean error response, since headers are already sent
// (see the route file for that failure mode). This soft timeout means we
// fail on our own terms, with an honest message, before that happens.
// PSI itself is the long pole (observed 5s-107s in testing, worst case so
// far well under two minutes) — the other stages (green check, CO2 calc,
// AI synthesis, with its one retry) are fast by comparison, on the order
// of a few seconds combined even in a slow case. maxDuration is 300s
// (confirmed 2026-07-29 — Fluid Compute is on for this project); this
// leaves a full minute of margin for the rest of the pipeline plus safety
// margin on top of that, while still being generous enough that PSI is
// very unlikely to ever legitimately hit it. If maxDuration changes,
// reconsider this value too.
const PSI_TIMEOUT_MS = 240_000;

export async function runPageSpeed(url: string): Promise<PageSpeedResult> {
  const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_PAGESPEED_API_KEY is not configured on the server.");
  }

  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
    url
  )}&key=${apiKey}&category=performance`;

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), PSI_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(endpoint, { method: "GET", signal: timeoutController.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        `The performance scan took longer than we allow (${Math.round(
          PSI_TIMEOUT_MS / 1000
        )}s) and was stopped. PageSpeed Insights is sometimes slow for heavier sites — try again.`
      );
    }
    throw new Error(
      "Could not reach Google PageSpeed Insights. Check your network connection and try again."
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body?.error?.message ?? "";
    } catch {
      // ignore parse failure, fall through with generic message
    }
    throw new Error(
      `PageSpeed Insights could not analyze this site${
        detail ? `: ${detail}` : ". It may be offline, blocking automated requests, or unreachable."
      }`
    );
  }

  const rawJson = await res.json();
  const parsed = pageSpeedResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new Error(
      "PageSpeed Insights returned an unexpected response shape for this site."
    );
  }

  const audits = parsed.data.lighthouseResult.audits;
  const totalByteWeight = audits["total-byte-weight"]?.numericValue;

  if (typeof totalByteWeight !== "number") {
    throw new Error(
      "PageSpeed Insights returned an unexpected response shape for this site."
    );
  }

  const performanceScore = parsed.data.lighthouseResult.categories.performance?.score ?? null;

  const opportunities: OptimizationOpportunity[] = [];
  for (const [auditId, audit] of Object.entries(audits)) {
    const savings = audit.details?.overallSavingsBytes;
    if (typeof savings === "number" && savings > 0) {
      opportunities.push({
        id: auditId,
        title: audit.title ?? auditId,
        description: audit.description ?? "",
        overallSavingsBytes: savings,
      });
    }
  }
  opportunities.sort((a, b) => b.overallSavingsBytes - a.overallSavingsBytes);

  const waterfall = extractWaterfall(rawJson);

  return {
    totalByteWeight,
    performanceScore,
    opportunities,
    waterfall,
  };
}
