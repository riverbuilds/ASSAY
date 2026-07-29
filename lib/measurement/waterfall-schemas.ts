import { z } from "zod";

// Raw-shape Zod schemas for the PSI audits that make up the resource
// waterfall. Kept separate from schemas.ts (the original 4-field schema)
// because this is a different concern: these are all "enrichment" data —
// if any one of these audits is missing or reshaped in a future PSI
// version, the pipeline should degrade to an empty array/null for that
// piece, never throw. total-byte-weight / performance score / the classic
// opportunity audits (still validated in schemas.ts) are the only fields
// the app treats as load-bearing.
//
// Audit ID mapping researched against live PSI responses on 2026-07-29 —
// Lighthouse has moved most "opportunity" audits to a differently-shaped
// "Insights" system. See lib/measurement/README.md for the full mapping.

export const networkRequestItemSchema = z
  .object({
    url: z.string(),
    resourceType: z.string().optional(),
    mimeType: z.string().optional(),
    transferSize: z.number().optional(),
    resourceSize: z.number().optional(),
    entity: z.string().optional(),
  })
  .passthrough();

export const resourceSummaryItemSchema = z
  .object({
    resourceType: z.string(),
    label: z.string().optional(),
    requestCount: z.number(),
    transferSize: z.number(),
  })
  .passthrough();

const thirdPartySubItemSchema = z
  .object({
    url: z.string(),
    transferSize: z.number().optional(),
    mainThreadTime: z.number().optional(),
  })
  .passthrough();

export const thirdPartyEntityItemSchema = z
  .object({
    entity: z.string(),
    transferSize: z.number().optional(),
    mainThreadTime: z.number().optional(),
    subItems: z
      .object({
        items: z.array(thirdPartySubItemSchema),
      })
      .optional(),
  })
  .passthrough();

const imageDeliverySubItemSchema = z
  .object({
    reason: z.string().optional(),
    wastedBytes: z.number().optional(),
  })
  .passthrough();

export const imageDeliveryItemSchema = z
  .object({
    url: z.string().optional(),
    totalBytes: z.number().optional(),
    wastedBytes: z.number().optional(),
    subItems: z
      .object({
        items: z.array(imageDeliverySubItemSchema),
      })
      .optional(),
  })
  .passthrough();

export const renderBlockingItemSchema = z
  .object({
    url: z.string(),
    wastedMs: z.number().optional(),
    totalBytes: z.number().optional(),
  })
  .passthrough();

export const legacyJavaScriptItemSchema = z
  .object({
    url: z.string(),
    wastedBytes: z.number().optional(),
  })
  .passthrough();

export const duplicatedJavaScriptItemSchema = z
  .object({
    url: z.string().optional(),
    wastedBytes: z.number().optional(),
  })
  .passthrough();

export const fontDisplayItemSchema = z
  .object({
    url: z.string(),
    wastedMs: z.number().optional(),
  })
  .passthrough();

export const documentLatencyChecklistSchema = z
  .object({
    serverResponseIsFast: z.object({ value: z.boolean() }).optional(),
    noRedirects: z.object({ value: z.boolean() }).optional(),
    usesCompression: z.object({ value: z.boolean() }).optional(),
  })
  .passthrough();

// Generic "table details with an items array" shape, used to defensively
// pull `details.items` out of an arbitrary audit without over-committing to
// its exact row shape up front.
export const tableDetailsSchema = z
  .object({
    type: z.string().optional(),
    items: z.array(z.unknown()).optional(),
  })
  .passthrough();
