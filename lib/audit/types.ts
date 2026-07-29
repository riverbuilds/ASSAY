import { SiteMeasurement } from "@/lib/measurement/site-measurement";
import { Synthesis } from "@/lib/ai/schema";

// The full shape sent to the client in the "result" stream event — the one
// source of truth for both the API route and the UI, replacing what used to
// be two hand-copied interfaces that could silently drift apart.
export interface AuditResult extends SiteMeasurement {
  ai: Synthesis | null;
  aiError: string | null;
}
