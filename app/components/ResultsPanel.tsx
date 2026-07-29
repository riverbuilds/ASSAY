import { AuditResult } from "@/lib/audit/types";
import { formatBytes, scanId } from "@/lib/format";
import Gauge from "./Gauge";
import HeroMetric from "./HeroMetric";
import StatStrip from "./StatStrip";
import Finding from "./Finding";
import RankedFixes from "./RankedFixes";

export default function ResultsPanel({
  result,
  completedAt,
  onNewScan,
}: {
  result: AuditResult;
  completedAt: Date | null;
  onNewScan: () => void;
}) {
  return (
    <div className="mt-10 flex flex-col gap-10 motion-safe:animate-[fadeIn_0.35s_ease-out]">
      <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
        <button
          type="button"
          onClick={onNewScan}
          className="font-mono text-[11px] tracking-[0.1em] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors rounded-[2px]"
        >
          &lsaquo; NEW SCAN
        </button>
        <div className="font-mono text-[11px] tracking-[0.05em] text-[var(--color-text-muted)] text-right">
          {result.hostname}
          {completedAt && <span className="ml-2 opacity-70">{scanId(completedAt)}</span>}
        </div>
      </div>

      <HeroMetric result={result} />

      <div>
        <div className="font-mono text-[11px] tracking-[0.14em] text-[var(--color-text-muted)] mb-3">
          PAGE WEIGHT VS. BENCHMARK
        </div>
        <Gauge valueBytes={result.totalByteWeight} benchmarkBytes={result.benchmark.averageBytes} />
        <div className="font-mono text-[11px] text-[var(--color-text-muted)] mt-1">
          {result.benchmark.percentVsAverage >= 0 ? "+" : ""}
          {result.benchmark.percentVsAverage.toFixed(0)}% vs. the{" "}
          {formatBytes(result.benchmark.averageBytes)} average page
        </div>
      </div>

      <StatStrip result={result} />
      <Finding result={result} />
      <RankedFixes result={result} />

      <div className="font-mono text-[10px] tracking-[0.08em] text-[var(--color-text-muted)] pt-2 border-t border-[var(--color-border)]">
        SOURCES: PAGESPEED INSIGHTS &middot; GREEN WEB FOUNDATION &middot; SUSTAINABLE WEB DESIGN
        MODEL
      </div>
    </div>
  );
}
