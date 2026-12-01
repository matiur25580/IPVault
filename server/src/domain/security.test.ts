import {describe,expect,it} from "vitest";
import {createAccessToken,hashPassword,verifyAccessToken,verifyPassword} from "./security.js";
describe("IPVault credential and token primitives",()=>{
 it("hashes passwords with a unique salt and verifies the password",async()=>{const a=await hashPassword("correct-horse-battery-staple");const b=await hashPassword("correct-horse-battery-staple");expect(a).not.toBe(b);expect(await verifyPassword("correct-horse-battery-staple",a)).toBe(true);expect(await verifyPassword("incorrect-password",a)).toBe(false);});
 it("signs short-lived organization-scoped access tokens",()=>{const token=createAccessToken({sub:"user-1",organizationId:"org-1",role:"viewer"});expect(verifyAccessToken(token)).toMatchObject({sub:"user-1",organizationId:"org-1",role:"viewer"});const [header,payload,signature]=token.split(".");const changed=(signature?.[0]==="A"?"B":"A")+(signature?.slice(1)??"");expect(verifyAccessToken([header,payload,changed].join("."))).toBeNull();});
 it("rejects malformed tokens",()=>{expect(verifyAccessToken("not-a-token")).toBeNull();expect(verifyAccessToken("a.b.c")).toBeNull();});
});