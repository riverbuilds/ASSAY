import { STAGES, StageId, StageStatus } from "@/lib/audit/stages";

export default function StepTracker({ steps }: { steps: Record<StageId, StageStatus> }) {
  return (
    <div className="mt-8 flex flex-col gap-2.5">
      {STAGES.map((s) => {
        const status = steps[s.id];
        return (
          <div key={s.id} className="flex items-center gap-3">
            <span
              aria-hidden
              className={`inline-block h-[7px] w-[7px] rounded-full shrink-0 ${
                status === "active" ? "motion-safe:animate-pulse" : ""
              }`}
              style={{
                backgroundColor:
                  status === "done"
                    ? "var(--color-good)"
                    : status === "error"
                    ? "var(--color-flag)"
                    : status === "active"
                    ? "var(--color-text-muted)"
                    : "transparent",
                border: status === "pending" ? "1px solid var(--color-border)" : "none",
              }}
            />
            <span
              className="font-mono text-[11px] tracking-[0.1em]"
              style={{
                color:
                  status === "pending"
                    ? "var(--color-text-muted)"
                    : status === "error"
                    ? "var(--color-flag)"
                    : "var(--color-text)",
              }}
            >
              {s.label}
            </span>
            {status === "active" && s.note && (
              <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                &mdash; {s.note}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
