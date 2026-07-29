import { greenCheckResponseSchema } from "./schemas";

export interface GreenCheckResult {
  green: boolean;
  hostedBy: string | null;
  inconclusive: boolean;
}

export async function runGreenCheck(hostname: string): Promise<GreenCheckResult> {
  try {
    const res = await fetch(
      `https://api.thegreenwebfoundation.org/api/v3/greencheck/${hostname}`
    );
    if (!res.ok) {
      return { green: false, hostedBy: null, inconclusive: true };
    }
    const rawJson = await res.json();
    const parsed = greenCheckResponseSchema.safeParse(rawJson);
    if (!parsed.success) {
      return { green: false, hostedBy: null, inconclusive: true };
    }
    return {
      green: Boolean(parsed.data.green),
      hostedBy: parsed.data.hosted_by ?? null,
      inconclusive: false,
    };
  } catch {
    return { green: false, hostedBy: null, inconclusive: true };
  }
}
