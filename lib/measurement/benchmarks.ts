// Static reference figures, not live data — illustrative comparison points
// only. Cited as such wherever they're shown in the UI.
export const BENCHMARKS = {
  blog: 1_500_000,
  ecommerce: 2_500_000,
  news: 3_000_000,
  saas: 1_800_000,
  portfolio: 1_200_000,
  average: 2_000_000, // general web average, used as default
} as const;

export function percentVsAverage(totalByteWeight: number): number {
  return ((totalByteWeight - BENCHMARKS.average) / BENCHMARKS.average) * 100;
}
