import {describe,expect,it} from "vitest";
import {parseEnv} from "./env.js";

const strongSecret="q7M!vR9#xL2@pT8$wN4^cK6&zF1*eH5+";

describe("IPVault environment security",()=>{
 it("keeps the development fallback outside production",()=>{
  expect(parseEnv({NODE_ENV:"development"}).JWT_SECRET).toBe("ipvault-development-secret-change-me");
  expect(parseEnv({NODE_ENV:"test"}).JWT_SECRET).toBe("ipvault-development-secret-change-me");
 });
 it("rejects a missing production secret when the fallback would otherwise apply",()=>{
  expect(()=>parseEnv({NODE_ENV:"production"})).toThrow(/unique high-entropy JWT_SECRET/);
 });
 it("rejects the known development default in production",()=>{
  expect(()=>parseEnv({NODE_ENV:"production",JWT_SECRET:"ipvault-development-secret-change-me"})).toThrow(/unique high-entropy JWT_SECRET/);
 });
 it.each([
  "replace-with-a-random-secret-at-least-32-characters",
  "change-me-this-is-a-long-placeholder-secret-value",
  "your-secret-value-that-is-long-enough-for-validation"
 ])("rejects recognizable placeholder secrets in production: %s",secret=>{
  expect(()=>parseEnv({NODE_ENV:"production",JWT_SECRET:secret})).toThrow(/unique high-entropy JWT_SECRET/);
 });
 it("rejects short production secrets",()=>{
  expect(()=>parseEnv({NODE_ENV:"production",JWT_SECRET:"too-short"})).toThrow();
 });
 it("accepts a sufficiently long non-placeholder production secret",()=>{
  expect(parseEnv({NODE_ENV:"production",JWT_SECRET:strongSecret}).JWT_SECRET).toBe(strongSecret);
 });
});
