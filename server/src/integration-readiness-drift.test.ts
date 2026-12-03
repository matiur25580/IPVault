import { describe, expect, it } from "vitest";
import { evaluatePlanReadinessDrift } from "./integration-readiness-drift.js";

describe("integration reconciliation readiness drift", () => {
  it("detects newly introduced blockers after a plan snapshot", () => {
    expect(evaluatePlanReadinessDrift(
      { state: "ready_for_operator", blockers: [] },
      { status: "draft", blockers: ["Legal review must be approved"] }
    )).toMatchObject({
      drifted: true, currentState: "blocked",
      addedBlockers: ["Legal review must be approved"], resolvedBlockers: []
    });
  });
  it("detects blockers resolved since the snapshot without mutating the plan", () => {
    expect(evaluatePlanReadinessDrift(
      { state: "blocked", blockers: ["Legal review must be approved"] },
      { status: "ready", blockers: [] }
    )).toMatchObject({
      drifted: true, currentState: "ready_for_operator",
      addedBlockers: [], resolvedBlockers: ["Legal review must be approved"]
    });
  });
  it("does not report drift when the snapshot and current profile agree", () => {
    expect(evaluatePlanReadinessDrift(
      { state: "blocked", blockers: ["Contract review pending"] },
      { status: "draft", blockers: ["Contract review pending"] }
    ).drifted).toBe(false);
  });
  it("normalizes duplicate and ordering differences", () => {
    expect(evaluatePlanReadinessDrift(
      { state: "blocked", blockers: ["B", "A", "A"] },
      { status: "draft", blockers: ["A", "B"] }
    ).drifted).toBe(false);
  });
});
