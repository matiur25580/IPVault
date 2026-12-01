import {Router} from "express";
import {z} from "zod";
import {asyncHandler} from "../middleware/async-handler.js";
import {allowRoles,authenticate} from "../middleware/auth.js";
import {createAccessToken,hashPassword,verifyPassword} from "../domain/security.js";
import {AuditEvent,Membership,Organization,User} from "../models/index.js";
const router=Router();
const registerSchema=z.object({organizationName:z.string().trim().min(2).max(120),organizationSlug:z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),name:z.string().trim().min(2).max(120),email:z.string().trim().email().max(254),password:z.string().min(12).max(128)});
const loginSchema=z.object({email:z.string().trim().email(),password:z.string().min(1).max(128),organizationSlug:z.string().trim().toLowerCase().optional()});
router.post("/register",asyncHandler(async(req,res)=>{
 const parsed=registerSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid registration details",details:parsed.error.flatten().fieldErrors}});return;}
 const data=parsed.data,email=data.email.toLowerCase();
 if(await User.exists({email})){res.status(409).json({error:{code:"EMAIL_IN_USE",message:"An account with this email already exists"}});return;}
 if(await Organization.exists({slug:data.organizationSlug})){res.status(409).json({error:{code:"ORGANIZATION_SLUG_IN_USE",message:"That organization URL is already taken"}});return;}
 let organization:any,user:any;
 try{
  organization=await Organization.create({name:data.organizationName,slug:data.organizationSlug});
  user=await User.create({name:data.name,email,passwordHash:await hashPassword(data.password)});
  const membership=await Membership.create({organizationId:organization._id,userId:user._id,role:"owner",status:"active"});
  await AuditEvent.create({organizationId:organization._id,actorId:user._id,action:"organization.created",entityType:"organization",entityId:organization._id.toString(),metadata:{slug:organization.slug}});
  const accessToken=createAccessToken({sub:user._id.toString(),organizationId:organization._id.toString(),role:"owner"});
  res.status(201).json({accessToken,tokenType:"Bearer",expiresIn:900,user:{id:user._id,name:user.name,email:user.email},organization:{id:organization._id,name:organization.name,slug:organization.slug},membership:{id:membership._id,role:membership.role}});
 }catch(error){if(user)await User.deleteOne({_id:user._id});if(organization){await Membership.deleteMany({organizationId:organization._id});await Organization.deleteOne({_id:organization._id});}throw error;}
}));
router.post("/login",asyncHandler(async(req,res)=>{
 const parsed=loginSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid login details"}});return;}
 const data=parsed.data,user=await User.findOne({email:data.email.toLowerCase(),status:"active"}).select("+passwordHash");
 if(!user||!(await verifyPassword(data.password,user.passwordHash))){res.status(401).json({error:{code:"INVALID_CREDENTIALS",message:"Email or password is incorrect"}});return;}
 const memberships=await Membership.find({userId:user._id,status:"active"}).populate("organizationId");
 const eligible=memberships.filter((m:any)=>m.organizationId&&m.organizationId.status==="active"&&(!data.organizationSlug||m.organizationId.slug===data.organizationSlug));
 if(eligible.length!==1){res.status(409).json({error:{code:eligible.length?"ORGANIZATION_REQUIRED":"NO_ACTIVE_MEMBERSHIP",message:eligible.length?"Specify an organizationSlug to select your workspace":"No active organization membership was found"}});return;}
 const membership:any=eligible[0],organization:any=membership.organizationId;
 const accessToken=createAccessToken({sub:user._id.toString(),organizationId:organization._id.toString(),role:membership.role});
 res.json({accessToken,tokenType:"Bearer",expiresIn:900,user:{id:user._id,name:user.name,email:user.email},organization:{id:organization._id,name:organization.name,slug:organization.slug},membership:{id:membership._id,role:membership.role}});
}));
router.get("/me",authenticate,asyncHandler(async(req,res)=>{
 const [user,organization]=await Promise.all([User.findById(req.auth!.sub).select("name email"),Organization.findOne({_id:req.auth!.organizationId,status:"active"}).select("name slug")]);
 if(!user||!organization){res.status(401).json({error:{code:"ACCOUNT_UNAVAILABLE",message:"Account or organization is unavailable"}});return;}
 res.json({user,organization,role:req.auth!.role});
}));
router.get("/members",authenticate,allowRoles("owner","admin"),asyncHandler(async(req,res)=>{
 const members=await Membership.find({organizationId:req.auth!.organizationId}).populate("userId","name email status").select("userId role status createdAt").lean();
 res.json({items:members});
}));
router.post("/members",authenticate,allowRoles("owner","admin"),asyncHandler(async(req,res)=>{
 const parsed=z.object({email:z.string().trim().email(),role:z.enum(["admin","ip_manager","counsel","viewer"])}).safeParse(req.body);
 if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide a valid member email and role"}});return;}
 const user=await User.findOne({email:parsed.data.email.toLowerCase(),status:"active"});
 if(!user){res.status(404).json({error:{code:"USER_NOT_FOUND",message:"Create an account for this user before adding them to the organization"}});return;}
 const membership=await Membership.create({organizationId:req.auth!.organizationId,userId:user._id,role:parsed.data.role,status:"active"});
 await AuditEvent.create({organizationId:req.auth!.organizationId,actorId:req.auth!.sub,action:"organization.member_added",entityType:"membership",entityId:membership._id.toString(),metadata:{memberId:user._id.toString(),role:membership.role}});
 res.status(201).json({item:{id:membership._id,user:{id:user._id,name:user.name,email:user.email},role:membership.role,status:membership.status}});
}));
export const identityRouter=router;