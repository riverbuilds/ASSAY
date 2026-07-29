import { OptimizationOpportunity } from "@/lib/measurement/pagespeed";
import { SYNTHESIS_SYSTEM_PROMPT, buildSynthesisUserPrompt } from "./prompts/synthesis";
import { synthesisSchema, Synthesis } from "./schema";

const MODEL = "gemini-flash-lite-latest";
const MAX_ATTEMPTS = 2; // one retry on schema-validation failure, per the
// non-negotiable rule: LLM output is schema-validated and rejected/retried
// on parse failure, never passed through unchecked.

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: 1500,
        },
      }),
    });
  } catch {
    throw new Error("Could not reach the Gemini API.");
  }

  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body?.error?.message ?? "";
    } catch {
      // ignore parse failure, fall through with generic message
    }
    throw new Error(`Gemini API request failed${detail ? `: ${detail}` : "."}`);
  }

  const data = await res.json();
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini did not return a text response for synthesis.");
  }
  return rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
}

export async function runAiSynthesis(input: {
  url: string;
  totalByteWeight: number;
  gramsPerVisit: number;
  green: boolean;
  hostedBy: string | null;
  opportunities: OptimizationOpportunity[];
  benchmarkAverage: number;
  percentVsAverage: number;
}): Promise<Synthesis> {
  const userPrompt = buildSynthesisUserPrompt(input);

  let lastError: string = "unknown error";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const systemPrompt =
      attempt === 1
        ? SYNTHESIS_SYSTEM_PROMPT
        : `${SYNTHESIS_SYSTEM_PROMPT} Your previous response failed schema validation (${lastError}). Return ONLY valid JSON matching the exact shape requested — no other text.`;

    let rawText: string;
    try {
      rawText = await callGemini(systemPrompt, userPrompt);
    } catch (err) {
      // Network/API failures aren't retried — only schema-validation
      // failures are, since a retry can't fix an unreachable API.
      throw err;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      lastError = "response was not valid JSON";
      continue;
    }

    const result = synthesisSchema.safeParse(parsedJson);
    if (result.success) {
      return result.data;
    }
    lastError = result.error.issues.map((i) => i.message).join("; ");
  }

  throw new Error(
    `Gemini returned a response that failed schema validation after ${MAX_ATTEMPTS} attempts: ${lastError}`
  );
}
