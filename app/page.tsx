"use client";

import { useRef, useState, FormEvent } from "react";
import { StageId, StageStatus, initialStageStatuses, AuditStreamEvent } from "@/lib/audit/stages";
import { AuditResult } from "@/lib/audit/types";
import StepTracker from "./components/StepTracker";
import ResultsPanel from "./components/ResultsPanel";

type Phase = "idle" | "running" | "done" | "error";

export default function Home() {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [steps, setSteps] = useState<Record<StageId, StageStatus>>(initialStageStatuses());
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [completedAt, setCompletedAt] = useState<Date | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleEvent(evt: AuditStreamEvent) {
    if (evt.type === "step") {
      setSteps((prev) => ({
        ...prev,
        [evt.id]: evt.status === "start" ? "active" : evt.status === "done" ? "done" : "error",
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
    setSteps(initialStageStatuses());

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
    setSteps(initialStageStatuses());
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const runningOrDone = phase === "running" || phase === "done" || phase === "error";

  return (
    <div className="flex flex-col flex-1 bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="w-full max-w-[720px] mx-auto px-5 sm:px-6 py-10 sm:py-14 flex-1 flex flex-col">
        {/* nameplate */}
        <div className="flex items-center justify-between mb-10 sm:mb-14">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-full.png" alt="Assay" className="h-[26px] w-auto shrink-0" />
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

        {runningOrDone && <StepTracker steps={steps} />}

        {phase === "error" && error && (
          <div className="mt-8 rounded-[4px] border border-[var(--color-flag)] bg-[var(--color-flag)]/[0.06] px-4 py-4">
            <div className="font-mono text-[11px] tracking-[0.12em] text-[var(--color-flag)] mb-1.5">
              ALERT
            </div>
            <p className="text-sm leading-relaxed">{error}</p>
          </div>
        )}

        {phase === "done" && result && (
          <ResultsPanel result={result} completedAt={completedAt} onNewScan={newScan} />
        )}
      </div>
    </div>
  );
}
