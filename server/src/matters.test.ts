import {describe,expect,it} from "vitest";
import {calculateMatterRisk,isAllowedMatterTransition} from "./routes/matters.js";
describe("IPVault M4 legal matter invariants",()=>{
 it("returns deterministic explainable risk components",()=>{
  expect(calculateMatterRisk(4,3,true,2)).toEqual({score:82,breakdown:{severity:48,assetExposure:18,deadlinePressure:12,jurisdictionComplexity:8}});
  expect(calculateMatterRisk(5,20,false,20).score).toBe(100);
 });
 it("rejects invalid risk inputs",()=>{expect(()=>calculateMatterRisk(0,1,false,1)).toThrow();expect(()=>calculateMatterRisk(2,-1,false,1)).toThrow();});
 it("guards legal matter lifecycle and requires terminal closure",()=>{
  expect(isAllowedMatterTransition("intake","assessment")).toBe(true);
  expect(isAllowedMatterTransition("assessment","active")).toBe(true);
  expect(isAllowedMatterTransition("intake","active")).toBe(false);
  expect(isAllowedMatterTransition("closed","active")).toBe(false);
  expect(isAllowedMatterTransition("active","settlement")).toBe(true);
 });
});
