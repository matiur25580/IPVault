import {describe,expect,it} from "vitest";
import {scorePortfolioAsset,validatePortfolioDecision} from "./portfolio.js";
describe("IP portfolio health scoring",()=>{
 it("returns explainable deterministic health bands",()=>{
  expect(scorePortfolioAsset({status:"registered",renewalDays:500,jurisdictionCount:3,activeLicenceCount:2,openMatterCount:0,maxMatterSeverity:0})).toMatchObject({score:90,band:"strong",components:{lifecycle:25,licensing:10}});
  expect(scorePortfolioAsset({status:"opposed",renewalDays:-2,jurisdictionCount:0,activeLicenceCount:0,openMatterCount:3,maxMatterSeverity:5}).band).toBe("critical");
 });
 it("clamps extreme values and handles renewal date absence",()=>{
  expect(scorePortfolioAsset({status:"registered",jurisdictionCount:100,activeLicenceCount:100,openMatterCount:0,maxMatterSeverity:0}).score).toBe(100);
  expect(scorePortfolioAsset({status:"draft",jurisdictionCount:0,activeLicenceCount:0,openMatterCount:0,maxMatterSeverity:0})).toMatchObject({components:{renewal:-5}});
 });
});
describe("portfolio review decisions",()=>{
 it("accepts only supported decisions and meaningful rationale",()=>{
  expect(validatePortfolioDecision("retain","Strategic asset with active product value")).toBe(true);
  expect(()=>validatePortfolioDecision("unknown","No reason")).toThrow();
  expect(()=>validatePortfolioDecision("abandon","short")).toThrow();
 });
});
