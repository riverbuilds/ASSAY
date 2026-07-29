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

export async function runPageSpeed(url: string): Promise<PageSpeedResult> {
  const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_PAGESPEED_API_KEY is not configured on the server.");
  }

  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
    url
  )}&key=${apiKey}&category=performance`;

  let res: Response;
  try {
    res = await fetch(endpoint, { method: "GET" });
  } catch {
    throw new Error(
      "Could not reach Google PageSpeed Insights. Check your network connection and try again."
    );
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
