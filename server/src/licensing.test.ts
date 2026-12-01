import {describe,expect,it} from "vitest";
import {calculateRoyalty,isAllowedAgreementTransition} from "./routes/licensing.js";
describe("IPVault M3 licensing invariants",()=>{
 it("calculates net revenue and royalty using integer minor units and basis points",()=>{
  expect(calculateRoyalty(125050,25050,750)).toEqual({netRevenueMinor:100000,amountDueMinor:7500});
  expect(calculateRoyalty(101,0,333)).toEqual({netRevenueMinor:101,amountDueMinor:3});
 });
 it("rejects invalid financial inputs",()=>{
  expect(()=>calculateRoyalty(100,101,500)).toThrow();
  expect(()=>calculateRoyalty(-1,0,500)).toThrow();
  expect(()=>calculateRoyalty(100,0,10001)).toThrow();
  expect(()=>calculateRoyalty(1.5,0,100)).toThrow();
 });
 it("requires review before activation and prevents terminal revival",()=>{
  expect(isAllowedAgreementTransition("draft","review")).toBe(true);
  expect(isAllowedAgreementTransition("review","active")).toBe(true);
  expect(isAllowedAgreementTransition("draft","active")).toBe(false);
  expect(isAllowedAgreementTransition("expired","active")).toBe(false);
  expect(isAllowedAgreementTransition("active","terminated")).toBe(true);
 });
});
