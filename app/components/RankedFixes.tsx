import { AuditResult } from "@/lib/audit/types";

export default function RankedFixes({ result }: { result: AuditResult }) {
  return (
    <div>
      <div className="font-mono text-[11px] tracking-[0.14em] text-[var(--color-text-muted)] mb-3">
        RANKED FIXES
      </div>
      {result.ai && result.ai.recommendations.length > 0 ? (
        <ol className="flex flex-col">
          {result.ai.recommendations.map((rec, i) => (
            <li key={i} className="flex gap-4 py-4 border-t border-[var(--color-border)] first:border-t-0">
              <span className="font-mono text-sm text-[var(--color-text-muted)] tabular-nums pt-0.5">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex-1 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-medium">{rec.title}</h3>
                  <span className="font-mono text-xs tabular-nums text-[var(--color-flag)] whitespace-nowrap">
                    &minus;{rec.estimatedSavingsKB} KB
                  </span>
                </div>
                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                  {rec.explanation}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : !result.ai && result.opportunities.length > 0 ? (
        <ol className="flex flex-col">
          {result.opportunities.slice(0, 5).map((opp, i) => (
            <li key={opp.id} className="flex gap-4 py-4 border-t border-[var(--color-border)] first:border-t-0">
              <span className="font-mono text-sm text-[var(--color-text-muted)] tabular-nums pt-0.5">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex-1 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-medium">{opp.title}</h3>
                  <span className="font-mono text-xs tabular-nums text-[var(--color-flag)] whitespace-nowrap">
                    &minus;{Math.round(opp.overallSavingsBytes / 1024)} KB
                  </span>
                </div>
                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                  Raw PageSpeed Insights audit &mdash; sorted by byte savings.
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">
          No major optimization opportunities were detected for this page.
        </p>
      )}
    </div>
  );
}
