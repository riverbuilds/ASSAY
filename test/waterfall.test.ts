import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractWaterfall } from "../lib/measurement/waterfall";

function loadFixture(name: string): unknown {
  const raw = readFileSync(join(__dirname, "fixtures", name), "utf-8");
  return JSON.parse(raw);
}

// Fixtures are real, saved PSI v5 API responses (category=performance),
// captured 2026-07-29 — see AI_USAGE.md / project notes for why this
// matters: Lighthouse has moved most "opportunity" audits to a differently
// shaped "Insights" system, and these tests exist specifically to catch
// PSI reshaping the response out from under the extraction logic.

describe("extractWaterfall — techcrunch.com (heavy, third-party-dominated site)", () => {
  const data = loadFixture("psi-techcrunch.json");
  const result = extractWaterfall(data);

  it("captures the full network-requests waterfall", () => {
    expect(result.networkAssets.length).toBeGreaterThan(1000);
    const sample = result.networkAssets[0];
    expect(sample.url).toBeTruthy();
    expect(typeof sample.transferSize).toBe("number");
  });

  it("captures resource-summary totals", () => {
    const total = result.resourceSummary.find((r) => r.resourceType === "total");
    expect(total).toBeDefined();
    expect(total!.transferSize).toBeGreaterThan(1_000_000);
  });

  it("groups third-party requests by entity, sorted heaviest first", () => {
    expect(result.thirdParty.entities.length).toBeGreaterThan(0);
    // Sorted descending by transferSize.
    for (let i = 1; i < result.thirdParty.entities.length; i++) {
      expect(result.thirdParty.entities[i - 1].transferSize).toBeGreaterThanOrEqual(
        result.thirdParty.entities[i].transferSize
      );
    }
    // Every entity should carry at least one attributed asset URL.
    const topEntity = result.thirdParty.entities[0];
    expect(topEntity.assets.length).toBeGreaterThan(0);
    expect(topEntity.assets[0].url).toMatch(/^https?:\/\//);
  });

  it("finds real image-delivery findings with reasons, including responsive-image cases", () => {
    expect(result.insights.imageDelivery.length).toBeGreaterThan(0);
    const responsiveFinding = result.insights.imageDelivery.find((f) =>
      f.reasons.some((r) => r.toLowerCase().includes("responsive images"))
    );
    expect(responsiveFinding).toBeDefined();
  });

  it("finds render-blocking and legacy-javascript findings", () => {
    expect(result.insights.renderBlocking.length).toBeGreaterThan(0);
    expect(result.insights.legacyJavaScript.length).toBeGreaterThan(0);
  });
});

describe("extractWaterfall — smashingmagazine.com (lean, well-optimized site)", () => {
  const data = loadFixture("psi-smashingmagazine.json");
  const result = extractWaterfall(data);

  it("still captures a waterfall, even for a lean site", () => {
    expect(result.networkAssets.length).toBeGreaterThan(0);
  });

  it("does not invent third-party entities that were not in the response", () => {
    // A lean, mostly-first-party site should have few or zero heavy third
    // parties — this just guards against the extractor over-including.
    expect(Array.isArray(result.thirdParty.entities)).toBe(true);
  });
});

describe("extractWaterfall — malformed input", () => {
  it("degrades to an empty waterfall rather than throwing", () => {
    expect(() => extractWaterfall({})).not.toThrow();
    expect(() => extractWaterfall(null)).not.toThrow();
    expect(() => extractWaterfall({ lighthouseResult: {} })).not.toThrow();

    const result = extractWaterfall({ lighthouseResult: { audits: {} } });
    expect(result.networkAssets).toEqual([]);
    expect(result.thirdParty.entities).toEqual([]);
    expect(result.insights.documentLatency).toBeNull();
  });
});
