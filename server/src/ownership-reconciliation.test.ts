import {describe,expect,it} from "vitest";
import {classifyOwnershipReconciliation,isIndependentReconciliationReviewer} from "./routes/governance.js";
describe("M13 ownership reconciliation classification",()=>{
 it("marks a consistent recorded transfer with assignment evidence and ready provider as reviewable",()=>{
  expect(classifyOwnershipReconciliation({expectedOwner:"Acme Ltd",proposedOwner:"Acme Ltd",transferDecision:"recorded",evidenceCount:2,profileStatus:"ready"})).toEqual({classification:"ready_for_review",blockers:[]});
 });
 it("flags a mismatch between current owner and recorded transferee as a conflict",()=>{
  const result=classifyOwnershipReconciliation({expectedOwner:"Old Owner",proposedOwner:"New Owner",transferDecision:"recorded",evidenceCount:1,profileStatus:"ready"});
  expect(result.classification).toBe("conflict");
  expect(result.blockers).toContain("Recorded transfer and current asset owner conflict");
 });
 it("classifies missing assignment evidence or unready provider as evidence gaps",()=>{
  expect(classifyOwnershipReconciliation({expectedOwner:"A",proposedOwner:"A",transferDecision:"recorded",evidenceCount:0,profileStatus:"ready"}).classification).toBe("evidence_gap");
  expect(classifyOwnershipReconciliation({expectedOwner:"A",proposedOwner:"A",transferDecision:"recorded",evidenceCount:1,profileStatus:"draft"}).classification).toBe("evidence_gap");
 });
 it("requires reviewer independence from both the case creator and transfer proposer",()=>{
  expect(isIndependentReconciliationReviewer("reviewer","creator","proposer")).toBe(true);
  expect(isIndependentReconciliationReviewer("creator","creator","proposer")).toBe(false);
  expect(isIndependentReconciliationReviewer("proposer","creator","proposer")).toBe(false);
 });
});
