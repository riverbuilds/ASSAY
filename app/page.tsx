"use client";

import { useRef, useState, FormEvent } from "react";
import Gauge from "./components/Gauge";

interface Opportunity {
  id: string;
  title: string;
  description: string;
  overallSavingsBytes: number;
}

interface AuditResult {
  url: string;
  hostname: string;
  performanceScore: number | null;
  totalByteWeight: number;
  co2GramsPerVisit: number;
  greenHosting: {
    green: boolean;
    hostedBy: string | null;
    inconclusive: boolean;
  };
  benchmark: {
    averageBytes: number;
    percentVsAverage: number;
  };
  opportunities: Opportunity[];
  ai: {
    summary: string;
    recommendations: {
      title: string;
      explanation: string;
      estimatedSavingsKB: number;
    }[];
  } | null;
  aiError: string | null;
}

type StepId = "validate" | "pagespeed" | "greenhost" | "co2" | "benchmark" | "synthesis";
type StepStatus = "pending" | "active" | "done" | "error";

const STEPS: { id: StepId; label: string; note?: string }[] = [
  { id: "validate", label: "VALIDATE URL" },
  { id: "pagespeed", label: "PAGESPEED SCAN", note: "up to 30s" },
  { id: "greenhost", label: "GREEN HOST CHECK" },
  { id: "co2", label: "CO2 CALCULATION" },
  { id: "benchmark", label: "BENCHMARK COMPARE" },
  { id: "synthesis", label: "AI SYNTHESIS" },
];

function initialSteps(): Record<StepId, StepStatus> {
  return {
    validate: "pending",
    pagespeed: "pending",
    greenhost: "pending",
    co2: "pending",
    benchmark: "pending",
    synthesis: "pending",
  };
}

function formatBytes(bytes: number) {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  return `${(bytes / 1000).toFixed(0)} KB`;
}

function scanId(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `AS-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(
    d.getHours()
  )}${pad(d.getMinutes())}`;
}

type Phase = "idle" | "running" | "done" | "error";

export default function Home() {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [steps, setSteps] = useState<Record<StepId, StepStatus>>(initialSteps());
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [completedAt, setCompletedAt] = useState<Date | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleEvent(evt: any) {
    if (evt.type === "step") {
      setSteps((prev) => ({
        ...prev,
        [evt.id as StepId]: evt.status === "start" ? "active" : evt.status === "done" ? "done" : "error",
      }));
    } else if (evt.type === "result") {
      setResult(evt.data as AuditResult);
      setCompletedAt(new Date());
      setPhase("done");
    } else if (evt.type === "error") {
      setError(evt.message ?? "The audit failed unexpectedly.");
      setPhase("error");
    }
  }

  async function runAudit(e: FormEvent) {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed || phase === "running") return;

    setPhase("running");
    setError(null);
    setResult(null);
    setSteps(initialSteps());

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? `Request failed with status ${res.status}.`);
        setPhase("error");
        return;
      }

      if (!res.body) {
        setError("The server did not return a response stream.");
        setPhase("error");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            handleEvent(JSON.parse(line));
          } catch {
            // ignore malformed line, stream continues
          }
        }
      }
      if (buffer.trim()) {
        try {
          handleEvent(JSON.parse(buffer));
        } catch {
          // ignore trailing malformed line
        }
      }
    } catch {
      setError("Lost connection to the audit service. Check your connection and try again.");
      setPhase("error");
    }
  }

  function newScan() {
    setPhase("idle");
    setResult(null);
    setError(null);
    setSteps(initialSteps());
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const runningOrDone = phase === "running" || phase === "done" || phase === "error";

  return (
    <div className="flex flex-col flex-1 bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="w-full max-w-[720px] mx-auto px-5 sm:px-6 py-10 sm:py-14 flex-1 flex flex-col">
        {/* nameplate */}
        <div className="flex items-baseline justify-between mb-10 sm:mb-14">
          <div className="font-mono text-xs tracking-[0.14em] text-[var(--color-text-muted)]">
            AS&#8209;01 <span className="text-[var(--color-border)]">·</span> ASSAY
          </div>
          <div className="font-mono text-[10px] tracking-[0.14em] text-[var(--color-text-muted)] hidden sm:block">
            SITE AUDIT INSTRUMENT
          </div>
        </div>

        {/* input row */}
        <form onSubmit={runAudit} className="flex flex-col gap-2">
          <label
            htmlFor="url-input"
            className="font-mono text-[11px] tracking-[0.12em] text-[var(--color-text-muted)]"
          >
            TARGET URL
          </label>
          <div className="flex items-stretch gap-2 sm:gap-3">
            <div className="flex-1 flex items-center gap-2 border-b border-[var(--color-border)] focus-within:border-[var(--color-good)] transition-colors">
              <span className="font-mono text-[var(--color-text-muted)] select-none">&rsaquo;</span>
              <input
                ref={inputRef}
                id="url-input"
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="example.com"
                disabled={phase === "running"}
                autoComplete="off"
                spellCheck={false}
                className="flex-1 bg-transparent py-3 font-mono text-sm sm:text-base outline-none placeholder:text-[var(--color-text-muted)]/60 disabled:opacity-50"
              />
            </div>
            <button
              type="submit"
              disabled={phase === "running" || !url.trim()}
              className="shrink-0 rounded-[4px] border border-[var(--color-good)] px-4 sm:px-6 font-mono text-xs tracking-[0.1em] text-[var(--color-good)] hover:bg-[var(--color-good)]/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {phase === "running" ? "RUNNING…" : phase === "done" ? "RUN AGAIN" : "RUN"}
            </button>
          </div>
        </form>

        {phase === "idle" && (
          <p className="mt-4 text-sm text-[var(--color-text-muted)] leading-relaxed max-w-[52ch]">
            Runs a live PageSpeed Insights scan, checks Green Web Foundation hosting data, and
            calculates CO2 per visit using the Sustainable Web Design model. Takes up to 30
            seconds &mdash; most of that is the PageSpeed scan.
          </p>
        )}

        {/* step tracker */}
        {runningOrDone && (
          <div className="mt-8 flex flex-col gap-2.5">
            {STEPS.map((s) => {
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
                      border:
                        status === "pending" ? "1px solid var(--color-border)" : "none",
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
        )}

        {/* error panel */}
        {phase === "error" && error && (
          <div className="mt-8 rounded-[4px] border border-[var(--color-flag)] bg-[var(--color-flag)]/[0.06] px-4 py-4">
            <div className="font-mono text-[11px] tracking-[0.12em] text-[var(--color-flag)] mb-1.5">
              ALERT
            </div>
            <p className="text-sm leading-relaxed">{error}</p>
          </div>
        )}

        {/* results */}
        {phase === "done" && result && (
          <div className="mt-10 flex flex-col gap-10 motion-safe:animate-[fadeIn_0.35s_ease-out]">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <button
                type="button"
                onClick={newScan}
                className="font-mono text-[11px] tracking-[0.1em] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors rounded-[2px]"
              >
                &lsaquo; NEW SCAN
              </button>
              <div className="font-mono text-[11px] tracking-[0.05em] text-[var(--color-text-muted)] text-right">
                {result.hostname}
                {completedAt && <span className="ml-2 opacity-70">{scanId(completedAt)}</span>}
              </div>
            </div>

            {/* hero metric */}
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

            {/* gauge */}
            <div>
              <div className="font-mono text-[11px] tracking-[0.14em] text-[var(--color-text-muted)] mb-3">
                PAGE WEIGHT VS. BENCHMARK
              </div>
              <Gauge
                valueBytes={result.totalByteWeight}
                benchmarkBytes={result.benchmark.averageBytes}
              />
              <div className="font-mono text-[11px] text-[var(--color-text-muted)] mt-1">
                {result.benchmark.percentVsAverage >= 0 ? "+" : ""}
                {result.benchmark.percentVsAverage.toFixed(0)}% vs. the {formatBytes(
                  result.benchmark.averageBytes
                )} average page
              </div>
            </div>

            {/* stat strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--color-border)] rounded-[4px] overflow-hidden">
              <div className="bg-[var(--color-surface)] px-4 py-3.5 flex flex-col gap-1">
                <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--color-text-muted)]">
                  PERF SCORE
                </span>
                <span className="font-mono text-lg tabular-nums">
                  {result.performanceScore !== null
                    ? Math.round(result.performanceScore * 100)
                    : "—"}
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
                  {result.greenHosting.inconclusive
                    ? "N/A"
                    : result.greenHosting.green
                    ? "YES"
                    : "NO"}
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

            {/* finding */}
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
                    {result.aiError ? `: ${result.aiError}` : "."} The measured data above and
                    the fixes below are real PageSpeed Insights output, unaffected by this
                    failure.
                  </p>
                </div>
              )}
            </div>

            {/* ranked fixes */}
            <div>
              <div className="font-mono text-[11px] tracking-[0.14em] text-[var(--color-text-muted)] mb-3">
                RANKED FIXES
              </div>
              {result.ai && result.ai.recommendations.length > 0 ? (
                <ol className="flex flex-col">
                  {result.ai.recommendations.map((rec, i) => (
                    <li
                      key={i}
                      className="flex gap-4 py-4 border-t border-[var(--color-border)] first:border-t-0"
                    >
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
                    <li
                      key={opp.id}
                      className="flex gap-4 py-4 border-t border-[var(--color-border)] first:border-t-0"
                    >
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

            <div className="font-mono text-[10px] tracking-[0.08em] text-[var(--color-text-muted)] pt-2 border-t border-[var(--color-border)]">
              SOURCES: PAGESPEED INSIGHTS &middot; GREEN WEB FOUNDATION &middot; SUSTAINABLE WEB
              DESIGN MODEL
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
