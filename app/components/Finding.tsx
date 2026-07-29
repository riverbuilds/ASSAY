import { AuditResult } from "@/lib/audit/types";

export default function Finding({ result }: { result: AuditResult }) {
  return (
    <div>
      <div className="font-mono text-[11px] tracking-[0.14em] text-[var(--color-text-muted)] mb-2">
        FINDING
      </div>
      {result.ai ? (
        <p className="text-sm leading-relaxed">{result.ai.summary}</p>
      ) : (
        <div className="rounded-[4px] border border-[var(--color-flag)] bg-[var(--color-flag)]/[0.06] px-4 py-3">
          <p className="text-sm leading-relaxed text-[var(--color-text)]">
            AI summary unavailable
            {result.aiError ? `: ${result.aiError}` : "."} The measured data above and the fixes
            below are real PageSpeed Insights output, unaffected by this failure.
          </p>
        </div>
      )}
    </div>
  );
}
