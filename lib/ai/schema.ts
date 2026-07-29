import { z } from "zod";

// Today's small synthesis output. This is the pre-Tier-1.3 shape — a short
// summary plus a flat recommendation list built from PSI's opportunity
// audits. It gets superseded by the richer remediation schema (assetUrls,
// category, severity, effort, estimatedReductionRatio, confidence,
// implementation, tradeoffs) once the pre-analysis + waterfall land; kept
// deliberately small and honest about what the model does today rather than
// pre-building fields nothing populates yet.
export const synthesisSchema = z.object({
  summary: z.string(),
  recommendations: z.array(
    z.object({
      title: z.string(),
      explanation: z.string(),
      estimatedSavingsKB: z.number(),
    })
  ),
});

export type Synthesis = z.infer<typeof synthesisSchema>;
