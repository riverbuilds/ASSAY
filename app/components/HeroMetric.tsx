import { AuditResult } from "@/lib/audit/types";

export default function HeroMetric({ result }: { result: AuditResult }) {
  return (
    <div>
      <div className="font-mono text-[11px] tracking-[0.14em] text-[var(--color-text-muted)] mb-1">
        CO2 / VISIT
      </div>
      <div className="font-mono font-semibold tabular-nums leading-none text-[clamp(2.75rem,10vw,4.5rem)]">
        {result.co2GramsPerVisit.toFixed(3)}
        <span className="text-[0.4em] ml-2 font-medium text-[var(--color-text-muted)]">g</span>
      </div>
      <div className="font-mono text-[11px] text-[var(--color-text-muted)] mt-2">
        Sustainable Web Design model
        {result.greenHosting.inconclusive
          ? " · green hosting check inconclusive, treated as non-green"
          : result.greenHosting.green
          ? " · green-hosted"
          : " · not green-hosted"}
      </div>
    </div>
  );
}
