import { NextRequest, NextResponse } from "next/server";
import { isRateLimited, clientIp } from "@/lib/rate-limit";
import { runPageSpeed } from "@/lib/measurement/pagespeed";
import { runGreenCheck } from "@/lib/measurement/green-web";
import { gramsPerVisit } from "@/lib/measurement/swd";
import { assembleSiteMeasurement } from "@/lib/measurement/site-measurement";
import { runAiSynthesis } from "@/lib/ai/synthesis";
import { StageId } from "@/lib/audit/stages";

export const dynamic = "force-dynamic";
// Vercel's actual ceiling here depends on plan/Fluid Compute status — being
// verified as of 2026-07-29 (Hobby without Fluid Compute: 60s hard cap;
// with Fluid Compute: up to 300s). Keep this at or below whatever that
// turns out to be, and see PSI_TIMEOUT_MS in lib/measurement/pagespeed.ts,
// which must stay meaningfully below this value — that's what makes the
// pipeline fail on its own terms instead of getting killed mid-stream.
//
// If this pipeline ever needs to run longer than any plan's ceiling
// allows, the fix is the same background-job + client-polling architecture
// already planned for the whole-site crawl (v2 task #17) — a job record,
// async processing, client polls for status. Build that once and point
// both this single-audit pipeline and the crawl at it, rather than
// duplicating the pattern.
export const maxDuration = 60;

const RATE_LIMIT_MAX_REQUESTS = 5;
const RATE_LIMIT_WINDOW_MS = 60_000;

interface AuditError {
  error: string;
}

function jsonError(message: string, status: number) {
  return NextResponse.json<AuditError>({ error: message }, { status });
}

function normalizeUrl(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;
  let candidate = raw.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.hostname.includes(".")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (isRateLimited(ip, RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS)) {
    return jsonError("Too many audits from this address. Wait a minute and try again.", 429);
  }

  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const normalizedUrl = normalizeUrl(body.url ?? "");
  if (!normalizedUrl) {
    return jsonError(
      "That doesn't look like a valid URL. Enter a real domain, e.g. example.com or https://example.com.",
      400
    );
  }

  const hostname = new URL(normalizedUrl).hostname;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(obj: unknown) {
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      }
      function stepStart(id: StageId) {
        send({ type: "step", id, status: "start" });
      }
      function stepDone(id: StageId, meta?: Record<string, unknown>) {
        send({ type: "step", id, status: "done", meta });
      }
      function stepError(id: StageId, message: string) {
        send({ type: "step", id, status: "error", message });
      }

      try {
        stepStart("validate");
        stepDone("validate", { url: normalizedUrl });

        stepStart("pagespeed");
        let pageSpeed;
        try {
          pageSpeed = await runPageSpeed(normalizedUrl);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Failed to analyze site performance.";
          stepError("pagespeed", message);
          send({ type: "error", message });
          controller.close();
          return;
        }
        stepDone("pagespeed", {
          totalByteWeight: pageSpeed.totalByteWeight,
          performanceScore: pageSpeed.performanceScore,
          opportunityCount: pageSpeed.opportunities.length,
        });

        stepStart("greenhost");
        const greenResult = await runGreenCheck(hostname);
        stepDone("greenhost", {
          green: greenResult.green,
          hostedBy: greenResult.hostedBy,
        });

        stepStart("co2");
        const co2GramsPerVisit = gramsPerVisit(pageSpeed.totalByteWeight, greenResult.green);
        stepDone("co2", { gramsPerVisit: co2GramsPerVisit });

        stepStart("benchmark");
        const measurement = assembleSiteMeasurement({
          url: normalizedUrl,
          hostname,
          pageSpeed,
          greenHosting: greenResult,
          co2GramsPerVisit,
        });
        stepDone("benchmark", { percentVsAverage: measurement.benchmark.percentVsAverage });

        stepStart("synthesis");
        let synthesis = null;
        let aiError: string | null = null;
        try {
          synthesis = await runAiSynthesis({
            url: normalizedUrl,
            totalByteWeight: pageSpeed.totalByteWeight,
            gramsPerVisit: co2GramsPerVisit,
            green: greenResult.green,
            hostedBy: greenResult.hostedBy,
            opportunities: pageSpeed.opportunities,
            benchmarkAverage: measurement.benchmark.averageBytes,
            percentVsAverage: measurement.benchmark.percentVsAverage,
          });
          stepDone("synthesis");
        } catch (err) {
          aiError = err instanceof Error ? err.message : "AI synthesis failed.";
          stepError("synthesis", aiError);
          // Non-fatal: the measured data below is still real and worth showing.
        }

        send({
          type: "result",
          data: {
            ...measurement,
            ai: synthesis,
            aiError,
          },
        });
        controller.close();
      } catch {
        send({
          type: "error",
          message: "Unexpected server error. Try again.",
        });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
