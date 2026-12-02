import {describe,expect,it} from "vitest";
import {isValidEvidenceReference,isValidSha256,isValidOwnershipDecision} from "./routes/governance.js";
describe("M9 chain-of-title governance",()=>{
 it("requires an independent reviewer and a pending proposal",()=>{
  expect(isValidOwnershipDecision("proposed","recorded","reviewer","proposer")).toBe(true);
  expect(isValidOwnershipDecision("proposed","rejected","reviewer","proposer")).toBe(true);
  expect(isValidOwnershipDecision("proposed","recorded","proposer","proposer")).toBe(false);
  expect(isValidOwnershipDecision("recorded","rejected","reviewer","proposer")).toBe(false);
 });
});
describe("M10 evidence metadata validation",()=>{
 it("accepts approved vault and HTTPS pointers but rejects unsafe references",()=>{
  expect(isValidEvidenceReference("vault://ip/evidence/001")).toBe(true);
  expect(isValidEvidenceReference("https://vault.example.com/evidence/001")).toBe(true);
  expect(isValidEvidenceReference("data:text/plain,secret")).toBe(false);
  expect(isValidEvidenceReference("vault://bad\nreference")).toBe(false);
 });
 it("requires a SHA-256 hex digest",()=>{
  expect(isValidSha256("a".repeat(64))).toBe(true);
  expect(isValidSha256("z".repeat(64))).toBe(false);
  expect(isValidSha256("a".repeat(63))).toBe(false);
 });
});
