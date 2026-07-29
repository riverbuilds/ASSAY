import { OptimizationOpportunity, PageSpeedResult } from "./pagespeed";
import { GreenCheckResult } from "./green-web";
import { BENCHMARKS, percentVsAverage } from "./benchmarks";

// The single normalized shape everything downstream reads from — nothing
// downstream (pre-analysis, the AI prompt, the UI) should reach back into
// raw PSI or GWF JSON. Today this holds only the summary-level fields the
// app already captures; Tier 1.1 extends it with the full resource
// waterfall (network-requests, resource-summary, third-party grouping, the
// *-insight audits) without changing this file's role as the one boundary
// everything else depends on.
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
  };
}
