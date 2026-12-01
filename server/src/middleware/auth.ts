import type { RequestHandler } from "express";
import { verifyAccessToken } from "../domain/security.js";
export const authenticate: RequestHandler = (request,response,next) => {
  const header=request.header("authorization");
  if (!header?.startsWith("Bearer ")) { response.status(401).json({error:{code:"UNAUTHENTICATED",message:"A valid bearer token is required"}}); return; }
  const claims=verifyAccessToken(header.slice(7));
  if (!claims) { response.status(401).json({error:{code:"INVALID_TOKEN",message:"The access token is invalid or expired"}}); return; }
  request.auth=claims; next();
};
export function allowRoles(...roles: Array<"owner"|"admin"|"ip_manager"|"counsel"|"viewer">): RequestHandler {
  return (request,response,next) => { if (!request.auth || !roles.includes(request.auth.role)) { response.status(403).json({error:{code:"FORBIDDEN",message:"Your role cannot perform this action"}}); return; } next(); };
}