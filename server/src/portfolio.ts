export type PortfolioHealthInput = { status: string; renewalDays?: number; jurisdictionCount: number; activeLicenceCount: number; openMatterCount: number; maxMatterSeverity: number };
export function scorePortfolioAsset(input: PortfolioHealthInput) {
  const components = {
    lifecycle: input.status === "registered" ? 25 : input.status === "under_review" ? 18 : input.status === "filed" ? 15 : input.status === "draft" ? 8 : input.status === "opposed" ? 0 : -15,
    renewal: input.renewalDays === undefined ? -5 : input.renewalDays < 0 ? -25 : input.renewalDays <= 90 ? -18 : input.renewalDays <= 365 ? -8 : 0,
    jurisdictionCoverage: Math.min(15, Math.max(0, input.jurisdictionCount) * 5),
    licensing: Math.min(15, Math.max(0, input.activeLicenceCount) * 5),
    legalExposure: -Math.min(30, Math.max(0, input.openMatterCount) * Math.max(1, input.maxMatterSeverity) * 3)
  };
  const score = Math.max(0, Math.min(100, 40 + Object.values(components).reduce((sum, value) => sum + value, 0)));
  const band = score >= 80 ? "strong" as const : score >= 60 ? "stable" as const : score >= 40 ? "watch" as const : "critical" as const;
  return { score, band, components };
}
export type PortfolioDecision = "retain" | "monetize" | "strengthen" | "abandon";
export function validatePortfolioDecision(decision: string, rationale: string) {
  if (!["retain", "monetize", "strengthen", "abandon"].includes(decision)) throw new Error("Portfolio decision is invalid");
  if (rationale.trim().length < 10 || rationale.trim().length > 2000) throw new Error("Decision rationale must contain 10–2000 characters");
  return true;
}
