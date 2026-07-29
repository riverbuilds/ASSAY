import { z } from "zod";

// Deliberately narrow: we only declare the shape of the fields we actually
// read today. `.passthrough()` on the audit entries means unrelated PSI
// fields don't fail validation — we're asserting "the fields we depend on
// exist and are the right type," not "we understand the whole PSI schema."
// This schema grows in lib/measurement/pagespeed.ts as the waterfall capture
// (network-requests, resource-summary, the *-insight audits) is added.

const auditSchema = z
  .object({
    title: z.string().optional(),
    description: z.string().optional(),
    score: z.number().nullable().optional(),
    numericValue: z.number().optional(),
    details: z
      .object({
        overallSavingsBytes: z.number().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export const pageSpeedResponseSchema = z
  .object({
    lighthouseResult: z
      .object({
        audits: z.record(z.string(), auditSchema),
        categories: z
          .object({
            performance: z
              .object({
                score: z.number().nullable(),
              })
              .passthrough()
              .optional(),
          })
          .passthrough(),
      })
      .passthrough(),
  })
  .passthrough();

export type PageSpeedResponse = z.infer<typeof pageSpeedResponseSchema>;

export const greenCheckResponseSchema = z
  .object({
    green: z.boolean().optional(),
    hosted_by: z.string().nullable().optional(),
  })
  .passthrough();

export type GreenCheckResponse = z.infer<typeof greenCheckResponseSchema>;
