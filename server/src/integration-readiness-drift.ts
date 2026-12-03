export type PlanReadinessSnapshot = { state: "blocked" | "ready_for_operator"; blockers: string[] };
export type CurrentProfileReadiness = { status: "draft" | "ready" | "disabled"; blockers: string[] };

export function evaluatePlanReadinessDrift(snapshot: PlanReadinessSnapshot, current: CurrentProfileReadiness) {
  const original = [...new Set(snapshot.blockers)].sort();
  const latest = [...new Set(current.blockers)].sort();
  const addedBlockers = latest.filter(item => !original.includes(item));
  const resolvedBlockers = original.filter(item => !latest.includes(item));
  const drifted = snapshot.state !== (latest.length ? "blocked" : "ready_for_operator")
    || current.status !== (latest.length ? "draft" : "ready")
    || addedBlockers.length > 0
    || resolvedBlockers.length > 0;
  return {
    drifted,
    currentState: latest.length ? "blocked" as const : "ready_for_operator" as const,
    currentProfileStatus: current.status,
    addedBlockers,
    resolvedBlockers,
    currentBlockers: latest
  };
}
