import { co2 } from "@tgwf/co2";

// Thin wrapper around @tgwf/co2 — the Green Web Foundation's own reference
// implementation of the Sustainable Web Design model. Every CO2 figure the
// app displays (current, projected, quick-wins-only, annualized) must be
// computed through this function, never estimated inline elsewhere, so
// there is exactly one place that touches the model.

export function gramsPerVisit(totalByteWeight: number, isGreenHosted: boolean): number {
  const swd = new co2({ model: "swd" });
  return swd.perVisit(totalByteWeight, isGreenHosted);
}
