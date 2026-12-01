import type { RequestHandler } from "express";
import { verifyAccessToken } from "../domain/security.js";
import { Membership,Organization,User } from "../models/index.js";
export const authenticate:RequestHandler=async(request,response,next)=>{
 const header=request.header("authorization");
 if(!header?.startsWith("Bearer ")){response.status(401).json({error:{code:"UNAUTHENTICATED",message:"A valid bearer token is required"}});return;}
 const claims=verifyAccessToken(header.slice(7));
 if(!claims){response.status(401).json({error:{code:"INVALID_TOKEN",message:"The access token is invalid or expired"}});return;}
 try{
  const [membership,user,organization]=await Promise.all([
   Membership.findOne({organizationId:claims.organizationId,userId:claims.sub,status:"active",role:claims.role}).select("_id"),
   User.findOne({_id:claims.sub,status:"active"}).select("_id"),
   Organization.findOne({_id:claims.organizationId,status:"active"}).select("_id")
  ]);
  if(!membership||!user||!organization){response.status(401).json({error:{code:"MEMBERSHIP_UNAVAILABLE",message:"The account or organization membership is no longer active"}});return;}
  request.auth=claims;next();
 }catch(error){next(error);}
};
export function allowRoles(...roles:Array<"owner"|"admin"|"ip_manager"|"counsel"|"viewer">):RequestHandler{
 return(request,response,next)=>{if(!request.auth||!roles.includes(request.auth.role)){response.status(403).json({error:{code:"FORBIDDEN",message:"Your role cannot perform this action"}});return;}next();};
}