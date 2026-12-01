import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/auth.js";
import { createAccessToken,hashPassword,verifyPassword } from "../domain/security.js";
import { Membership,Organization,User } from "../models/index.js";
const router=Router();
const registerSchema=z.object({organizationName:z.string().trim().min(2).max(120),organizationSlug:z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),name:z.string().trim().min(2).max(120),email:z.string().trim().email().max(254),password:z.string().min(12).max(128)});
const loginSchema=z.object({email:z.string().email(),password:z.string().min(1).max(128),organizationSlug:z.string().trim().toLowerCase().optional()});
router.post("/register",asyncHandler(async(req,res)=>{
 const parsed=registerSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid registration details",details:parsed.error.flatten().fieldErrors}});return;}
 const data=parsed.data;const email=data.email.toLowerCase();
 if(await User.exists({email})){res.status(409).json({error:{code:"EMAIL_IN_USE",message:"An account with this email already exists"}});return;}
 if(await Organization.exists({slug:data.organizationSlug})){res.status(409).json({error:{code:"ORGANIZATION_SLUG_IN_USE",message:"That organization URL is already taken"}});return;}
 let organization:any;let user:any;
 try {
  organization=await Organization.create({name:data.organizationName,slug:data.organizationSlug});
  user=await User.create({name:data.name,email,passwordHash:await hashPassword(data.password)});
  const membership=await Membership.create({organizationId:organization._id,userId:user._id,role:"owner",status:"active"});
  const token=createAccessToken({sub:user._id.toString(),organizationId:organization._id.toString(),role:"owner"});
  res.status(201).json({accessToken:token,tokenType:"Bearer",expiresIn:900,user:{id:user._id,name:user.name,email:user.email},organization:{id:organization._id,name:organization.name,slug:organization.slug},membership:{id:membership._id,role:membership.role}});
 } catch(error) { if(user) await User.deleteOne({_id:user._id}); if(organization) await Organization.deleteOne({_id:organization._id}); throw error; }
}));
router.post("/login",asyncHandler(async(req,res)=>{
 const parsed=loginSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid login details"}});return;}
 const data=parsed.data;const user=await User.findOne({email:data.email.toLowerCase(),status:"active"}).select("+passwordHash");
 if(!user || !(await verifyPassword(data.password,user.passwordHash))){res.status(401).json({error:{code:"INVALID_CREDENTIALS",message:"Email or password is incorrect"}});return;}
 const memberships=await Membership.find({userId:user._id,status:"active"}).populate("organizationId");
 const eligible=memberships.filter((m:any)=>m.organizationId && m.organizationId.status==="active" && (!data.organizationSlug || m.organizationId.slug===data.organizationSlug));
 if(eligible.length!==1){res.status(409).json({error:{code:eligible.length?"ORGANIZATION_REQUIRED":"NO_ACTIVE_MEMBERSHIP",message:eligible.length?"Specify an organizationSlug to select your workspace":"No active organization membership was found"}});return;}
 const membership:any=eligible[0];const organization:any=membership.organizationId;
 const accessToken=createAccessToken({sub:user._id.toString(),organizationId:organization._id.toString(),role:membership.role});
 res.json({accessToken,tokenType:"Bearer",expiresIn:900,user:{id:user._id,name:user.name,email:user.email},organization:{id:organization._id,name:organization.name,slug:organization.slug},membership:{id:membership._id,role:membership.role}});
}));
router.get("/me",authenticate,asyncHandler(async(req,res)=>{
 const [user,organization]=await Promise.all([User.findById(req.auth!.sub).select("name email"),Organization.findOne({_id:req.auth!.organizationId,status:"active"}).select("name slug")]);
 if(!user||!organization){res.status(401).json({error:{code:"ACCOUNT_UNAVAILABLE",message:"Account or organization is unavailable"}});return;}
 res.json({user,organization,role:req.auth!.role});
}));
export const identityRouter=router;