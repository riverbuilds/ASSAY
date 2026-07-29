import {
  networkRequestItemSchema,
  resourceSummaryItemSchema,
  thirdPartyEntityItemSchema,
  imageDeliveryItemSchema,
  renderBlockingItemSchema,
  legacyJavaScriptItemSchema,
  duplicatedJavaScriptItemSchema,
  fontDisplayItemSchema,
  documentLatencyChecklistSchema,
} from "./waterfall-schemas";

export interface NetworkAsset {
  url: string;
  resourceType: string;
  mimeType: string;
  transferSize: number;
  resourceSize: number;
  entity: string | null;
}

export interface ResourceSummaryEntry {
  resourceType: string;
  label: string;
  requestCount: number;
  transferSize: number;
}

export interface ThirdPartyAsset {
  url: string;
  transferSize: number;
  mainThreadTime: number;
}

export interface ThirdPartyEntity {
  entity: string;
  transferSize: number;
  mainThreadTime: number;
  assets: ThirdPartyAsset[];
}

export interface ThirdPartySummary {
  entities: ThirdPartyEntity[];
  totalTransferSize: number;
  totalRequests: number;
}

export interface ImageDeliveryFinding {
  url: string;
  totalBytes: number;
  wastedBytes: number;
  reasons: string[];
}

export interface RenderBlockingFinding {
  url: string;
  wastedMs: number;
  totalBytes: number;
}

export interface LegacyJavaScriptFinding {
  url: string;
  wastedBytes: number;
}

export interface DuplicatedJavaScriptFinding {
  url: string;
  wastedBytes: number;
}

export interface FontDisplayFinding {
  url: string;
  wastedMs: number;
}

export interface DocumentLatencyFinding {
  serverResponseIsFast: boolean;
  noRedirects: boolean;
  usesCompression: boolean;
}

export interface WaterfallData {
  networkAssets: NetworkAsset[];
  resourceSummary: ResourceSummaryEntry[];
  thirdParty: ThirdPartySummary;
  insights: {
    imageDelivery: ImageDeliveryFinding[];
    renderBlocking: RenderBlockingFinding[];
    legacyJavaScript: LegacyJavaScriptFinding[];
    duplicatedJavaScript: DuplicatedJavaScriptFinding[];
    fontDisplay: FontDisplayFinding[];
    documentLatency: DocumentLatencyFinding | null;
  };
}

function emptyWaterfall(): WaterfallData {
  return {
    networkAssets: [],
    resourceSummary: [],
    thirdParty: { entities: [], totalTransferSize: 0, totalRequests: 0 },
    insights: {
      imageDelivery: [],
      renderBlocking: [],
      legacyJavaScript: [],
      duplicatedJavaScript: [],
      fontDisplay: [],
      documentLatency: null,
    },
  };
}

function auditItems(audits: Record<string, unknown>, id: string): unknown[] {
  const audit = audits[id];
  if (!audit || typeof audit !== "object") return [];
  const details = (audit as { details?: unknown }).details;
  if (!details || typeof details !== "object") return [];
  const items = (details as { items?: unknown }).items;
  return Array.isArray(items) ? items : [];
}

// Every field here is enrichment, not load-bearing: if PSI reshapes or
// drops an audit, the corresponding array comes back empty rather than
// throwing. total-byte-weight and the classic opportunity audits (parsed in
// pagespeed.ts) remain the only fields the pipeline treats as required.
export function extractWaterfall(rawJson: unknown): WaterfallData {
  const audits = (rawJson as { lighthouseResult?: { audits?: unknown } })?.lighthouseResult
    ?.audits;
  if (!audits || typeof audits !== "object") return emptyWaterfall();
  const auditsRecord = audits as Record<string, unknown>;

  const networkAssets: NetworkAsset[] = [];
  for (const raw of auditItems(auditsRecord, "network-requests")) {
    const parsed = networkRequestItemSchema.safeParse(raw);
    if (!parsed.success) continue;
    networkAssets.push({
      url: parsed.data.url,
      resourceType: parsed.data.resourceType ?? "Other",
      mimeType: parsed.data.mimeType ?? "",
      transferSize: parsed.data.transferSize ?? 0,
      resourceSize: parsed.data.resourceSize ?? 0,
      entity: parsed.data.entity ?? null,
    });
  }

  const resourceSummary: ResourceSummaryEntry[] = [];
  for (const raw of auditItems(auditsRecord, "resource-summary")) {
    const parsed = resourceSummaryItemSchema.safeParse(raw);
    if (!parsed.success) continue;
    resourceSummary.push({
      resourceType: parsed.data.resourceType,
      label: parsed.data.label ?? parsed.data.resourceType,
      requestCount: parsed.data.requestCount,
      transferSize: parsed.data.transferSize,
    });
  }

  const thirdPartyEntities: ThirdPartyEntity[] = [];
  let thirdPartyTotalBytes = 0;
  let thirdPartyTotalRequests = 0;
  for (const raw of auditItems(auditsRecord, "third-parties-insight")) {
    const parsed = thirdPartyEntityItemSchema.safeParse(raw);
    if (!parsed.success) continue;
    const assets: ThirdPartyAsset[] = (parsed.data.subItems?.items ?? []).map((si) => ({
      url: si.url,
      transferSize: si.transferSize ?? 0,
      mainThreadTime: si.mainThreadTime ?? 0,
    }));
    const transferSize =
      parsed.data.transferSize ?? assets.reduce((sum, a) => sum + a.transferSize, 0);
    thirdPartyEntities.push({
      entity: parsed.data.entity,
      transferSize,
      mainThreadTime: parsed.data.mainThreadTime ?? 0,
      assets,
    });
    thirdPartyTotalBytes += transferSize;
    thirdPartyTotalRequests += assets.length;
  }
  thirdPartyEntities.sort((a, b) => b.transferSize - a.transferSize);

  const imageDelivery: ImageDeliveryFinding[] = [];
  for (const raw of auditItems(auditsRecord, "image-delivery-insight")) {
    const parsed = imageDeliveryItemSchema.safeParse(raw);
    if (!parsed.success || !parsed.data.url) continue;
    const subItems = parsed.data.subItems?.items ?? [];
    imageDelivery.push({
      url: parsed.data.url,
      totalBytes: parsed.data.totalBytes ?? 0,
      wastedBytes: parsed.data.wastedBytes ?? 0,
      reasons: subItems.map((si) => si.reason).filter((r): r is string => Boolean(r)),
    });
  }

  const renderBlocking: RenderBlockingFinding[] = [];
  for (const raw of auditItems(auditsRecord, "render-blocking-insight")) {
    const parsed = renderBlockingItemSchema.safeParse(raw);
    if (!parsed.success) continue;
    renderBlocking.push({
      url: parsed.data.url,
      wastedMs: parsed.data.wastedMs ?? 0,
      totalBytes: parsed.data.totalBytes ?? 0,
    });
  }

  const legacyJavaScript: LegacyJavaScriptFinding[] = [];
  for (const raw of auditItems(auditsRecord, "legacy-javascript-insight")) {
    const parsed = legacyJavaScriptItemSchema.safeParse(raw);
    if (!parsed.success) continue;
    legacyJavaScript.push({ url: parsed.data.url, wastedBytes: parsed.data.wastedBytes ?? 0 });
  }

  const duplicatedJavaScript: DuplicatedJavaScriptFinding[] = [];
  for (const raw of auditItems(auditsRecord, "duplicated-javascript-insight")) {
    const parsed = duplicatedJavaScriptItemSchema.safeParse(raw);
    if (!parsed.success || !parsed.data.url) continue;
    duplicatedJavaScript.push({
      url: parsed.data.url,
      wastedBytes: parsed.data.wastedBytes ?? 0,
    });
  }

  const fontDisplay: FontDisplayFinding[] = [];
  for (const raw of auditItems(auditsRecord, "font-display-insight")) {
    const parsed = fontDisplayItemSchema.safeParse(raw);
    if (!parsed.success) continue;
    fontDisplay.push({ url: parsed.data.url, wastedMs: parsed.data.wastedMs ?? 0 });
  }

  let documentLatency: DocumentLatencyFinding | null = null;
  const documentLatencyAudit = auditsRecord["document-latency-insight"] as
    | { details?: { items?: unknown } }
    | undefined;
  const checklistParsed = documentLatencyChecklistSchema.safeParse(
    documentLatencyAudit?.details?.items
  );
  if (checklistParsed.success) {
    documentLatency = {
      serverResponseIsFast: checklistParsed.data.serverResponseIsFast?.value ?? true,
      noRedirects: checklistParsed.data.noRedirects?.value ?? true,
      usesCompression: checklistParsed.data.usesCompression?.value ?? true,
    };
  }

  return {
    networkAssets,
    resourceSummary,
    thirdParty: {
      entities: thirdPartyEntities,
      totalTransferSize: thirdPartyTotalBytes,
      totalRequests: thirdPartyTotalRequests,
    },
    insights: {
      imageDelivery,
      renderBlocking,
      legacyJavaScript,
      duplicatedJavaScript,
      fontDisplay,
      documentLatency,
    },
  };
}
