import { AuditResult } from "@/lib/audit/types";
import { formatBytes } from "@/lib/format";

export default function StatStrip({ result }: { result: AuditResult }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--color-border)] rounded-[4px] overflow-hidden">
      <div className="bg-[var(--color-surface)] px-4 py-3.5 flex flex-col gap-1">
        <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--color-text-muted)]">
          PERF SCORE
        </span>
        <span className="font-mono text-lg tabular-nums">
          {result.performanceScore !== null ? Math.round(result.performanceScore * 100) : "—"}
        </span>
      </div>
      <div className="bg-[var(--color-surface)] px-4 py-3.5 flex flex-col gap-1">
        <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--color-text-muted)]">
          GREEN HOSTING
        </span>
        <span className="flex items-center gap-2 font-mono text-lg">
          <span
            aria-hidden
            className="inline-block h-2 w-2 rounded-full"
            style={{
              backgroundColor: result.greenHosting.inconclusive
                ? "var(--color-text-muted)"
                : result.greenHosting.green
                ? "var(--color-good)"
                : "var(--color-flag)",
            }}
          />
          {result.greenHosting.inconclusive ? "N/A" : result.greenHosting.green ? "YES" : "NO"}
        </span>
        {result.greenHosting.hostedBy && (
          <span className="text-xs text-[var(--color-text-muted)]">
            {result.greenHosting.hostedBy}
          </span>
        )}
      </div>
      <div className="bg-[var(--color-surface)] px-4 py-3.5 flex flex-col gap-1">
        <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--color-text-muted)]">
          PAGE WEIGHT
        </span>
        <span className="font-mono text-lg tabular-nums">
          {formatBytes(result.totalByteWeight)}
        </span>
      </div>
    </div>
  );
}
