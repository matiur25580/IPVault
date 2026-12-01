import {afterAll,describe,expect,it} from "vitest";
import {createServer,type Server} from "node:http";
import {app} from "./app.js";
let server:Server;let baseUrl:string;
afterAll(()=>server?.close());
describe("IPVault API",()=>{
 it("exposes API identity and version",async()=>{server=createServer(app);await new Promise<void>(resolve=>server.listen(0,resolve));const address=server.address();if(!address||typeof address==="string")throw new Error("Test server did not bind");baseUrl=`http://127.0.0.1:${address.port}`;const response=await fetch(baseUrl+"/api/v1");expect(response.status).toBe(200);expect(await response.json()).toMatchObject({name:"IPVault API",version:"v1"});});
 it("returns structured not-found errors",async()=>{const response=await fetch(baseUrl+"/missing");expect(response.status).toBe(404);expect(await response.json()).toMatchObject({error:{code:"NOT_FOUND"}});});
 it("protects tenant asset APIs from unauthenticated access",async()=>{const response=await fetch(baseUrl+"/api/v1/assets");expect(response.status).toBe(401);expect(await response.json()).toMatchObject({error:{code:"UNAUTHENTICATED"}});});
 it("validates organization registration before database writes",async()=>{const response=await fetch(baseUrl+"/api/v1/auth/register",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({organizationName:"X",organizationSlug:"Bad Slug",name:"A",email:"not-an-email",password:"short"})});expect(response.status).toBe(400);expect(await response.json()).toMatchObject({error:{code:"VALIDATION_ERROR"}});});
});