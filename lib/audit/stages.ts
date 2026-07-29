// Single source of truth for pipeline stage IDs and their display labels.
// Imported by both the server route (which emits stage events over the
// NDJSON stream) and the client (which renders the step tracker). Previously
// this was two hand-duplicated local unions that had to be kept in sync by
// hand — add a new stage here once and both sides pick it up.

export type StageId =
  | "validate"
  | "pagespeed"
  | "greenhost"
  | "co2"
  | "benchmark"
  | "synthesis";

export type StageStatus = "pending" | "active" | "done" | "error";

export interface StageMeta {
  id: StageId;
  label: string;
  note?: string;
}

export const STAGES: StageMeta[] = [
  { id: "validate", label: "VALIDATE URL" },
  { id: "pagespeed", label: "PAGESPEED SCAN", note: "up to 30s" },
  { id: "greenhost", label: "GREEN HOST CHECK" },
  { id: "co2", label: "CO2 CALCULATION" },
  { id: "benchmark", label: "BENCHMARK COMPARE" },
  { id: "synthesis", label: "AI SYNTHESIS" },
];

export function initialStageStatuses(): Record<StageId, StageStatus> {
  return STAGES.reduce(
    (acc, s) => ({ ...acc, [s.id]: "pending" as StageStatus }),
    {} as Record<StageId, StageStatus>
  );
}

// NDJSON event shapes streamed from the audit route to the client. `data` on
// the result event is `unknown` here deliberately — the route and the page
// share the concrete AuditResult type (lib/audit/types.ts) rather than this
// module depending on it, to avoid a circular import between the two.
export type AuditStreamEvent =
  | { type: "step"; id: StageId; status: "start" }
  | { type: "step"; id: StageId; status: "done"; meta?: Record<string, unknown> }
  | { type: "step"; id: StageId; status: "error"; message: string }
  | { type: "result"; data: unknown }
  | { type: "error"; message: string };
