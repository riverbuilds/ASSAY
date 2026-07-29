import { OptimizationOpportunity, PageSpeedResult } from "./pagespeed";
import { GreenCheckResult } from "./green-web";
import { BENCHMARKS, percentVsAverage } from "./benchmarks";
import { WaterfallData } from "./waterfall";

// The single normalized shape everything downstream reads from — nothing
// downstream (pre-analysis, the AI prompt, the UI) should reach back into
// raw PSI or GWF JSON. `waterfall` holds the full resource waterfall
// (network-requests, resource-summary, third-party grouping by entity, the
// *-insight audit findings) added at Tier 1.1; everything else is the
// summary-level data the app captured before that.
export interface SiteMeasurement {
  url: string;
  hostname: string;
  totalByteWeight: number;
  performanceScore: number | null;
  opportunities: OptimizationOpportunity[];
  greenHosting: GreenCheckResult;
  co2GramsPerVisit: number;
  benchmark: {
    averageBytes: number;
    percentVsAverage: number;
  };
  waterfall: WaterfallData;
}

export function assembleSiteMeasurement(input: {
  url: string;
  hostname: string;
  pageSpeed: PageSpeedResult;
  greenHosting: GreenCheckResult;
  co2GramsPerVisit: number;
}): SiteMeasurement {
  return {
    url: input.url,
    hostname: input.hostname,
    totalByteWeight: input.pageSpeed.totalByteWeight,
    performanceScore: input.pageSpeed.performanceScore,
    opportunities: input.pageSpeed.opportunities,
    greenHosting: input.greenHosting,
    co2GramsPerVisit: input.co2GramsPerVisit,
    benchmark: {
      averageBytes: BENCHMARKS.average,
      percentVsAverage: percentVsAverage(input.pageSpeed.totalByteWeight),
    },
    waterfall: input.pageSpeed.waterfall,
  };
}
