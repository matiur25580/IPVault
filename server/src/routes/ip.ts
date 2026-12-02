import {createHmac,randomBytes,timingSafeEqual,scrypt as scryptCallback} from "node:crypto";
import {promisify} from "node:util";
import {Router,type Request,type Response,type NextFunction} from "express";
import mongoose,{Schema} from "mongoose";
import {z} from "zod";
import {env} from "../config/env.js";

const scrypt=promisify(scryptCallback);
const roles=["owner","admin","ip_manager","counsel","analyst","viewer"] as const;
type Role=typeof roles[number];
export type Session={userId:string;organizationId:string;role:Role;name:string;email:string};
export type AuthRequest=Request&{session?:Session};
export const model=<T>(name:string,schema:Schema<T>)=>(mongoose.models[name] as mongoose.Model<T>|undefined)||mongoose.model<T>(name,schema);
export const User=model("IPVaultUser",new Schema({name:{type:String,required:true,trim:true},email:{type:String,required:true,lowercase:true,unique:true,index:true},passwordHash:{type:String,required:true},organizationId:{type:Schema.Types.ObjectId,required:true,index:true},role:{type:String,enum:roles,required:true},active:{type:Boolean,default:true}},{timestamps:true}));
const Organization=model("IPVaultOrganization",new Schema({name:{type:String,required:true,trim:true},slug:{type:String,required:true,unique:true}},{timestamps:true}));
const assetTypes=["patent","trademark","copyright","industrial_design","trade_secret"] as const;
const assetStatuses=["draft","filed","under_review","registered","opposed","expired","abandoned"] as const;
export const Asset=model("IPVaultAsset",new Schema({organizationId:{type:Schema.Types.ObjectId,required:true,index:true},assetCode:{type:String,required:true,uppercase:true,trim:true},title:{type:String,required:true,trim:true},type:{type:String,enum:assetTypes,required:true},description:{type:String,trim:true,default:""},ownerName:{type:String,required:true,trim:true},creators:[{type:String,trim:true}],businessUnit:{type:String,trim:true,default:""},jurisdictions:[{type:String,uppercase:true,trim:true}],applicationNumber:{type:String,trim:true,default:""},registrationNumber:{type:String,trim:true,default:""},filingReference:{type:String,trim:true,default:""},filedAt:{type:Date,default:null},registeredAt:{type:Date,default:null},renewalDueAt:{type:Date,default:null},status:{type:String,enum:assetStatuses,default:"draft"},confidentiality:{type:String,enum:["public","internal","confidential","restricted"],default:"internal"}},{timestamps:true}).index({organizationId:1,assetCode:1},{unique:true}));
const Audit=model("IPVaultAudit",new Schema({organizationId:{type:Schema.Types.ObjectId,required:true,index:true,immutable:true},actorId:{type:Schema.Types.ObjectId,required:true,immutable:true},action:{type:String,required:true,immutable:true},resourceType:{type:String,required:true,immutable:true},resourceId:{type:Schema.Types.ObjectId,required:true,immutable:true},details:{type:Schema.Types.Mixed,immutable:true},at:{type:Date,default:Date.now,immutable:true}},{versionKey:false}));
const fail=(res:Response,status:number,code:string,message:string)=>res.status(status).json({error:{code,message}});
const asyncRoute=(fn:(req:AuthRequest,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{void fn(req as AuthRequest,res,next).catch(next);};
const hashPassword=async(password:string)=>{const salt=randomBytes(16).toString("hex");const key=await scrypt(password,salt,64) as Buffer;return salt+":"+key.toString("hex");};
const verifyPassword=async(password:string,stored:string)=>{const [salt,hex]=stored.split(":");if(!salt||!hex)return false;const key=await scrypt(password,salt,64) as Buffer;const expected=Buffer.from(hex,"hex");return key.length===expected.length&&timingSafeEqual(key,expected);};
const signToken=(id:string)=>{const payload=Buffer.from(JSON.stringify({sub:id,exp:Date.now()+8*60*60*1000})).toString("base64url");return payload+"."+createHmac("sha256",env.JWT_SECRET).update(payload).digest("base64url");};
export const authenticate=asyncRoute(async(req,res,next)=>{
 const raw=req.header("authorization")?.replace(/^Bearer\s+/i,"");if(!raw)return fail(res,401,"UNAUTHENTICATED","Sign in is required");
 const [payload,signature]=raw.split(".");if(!payload||!signature)return fail(res,401,"INVALID_TOKEN","Access token is invalid");
 const expected=createHmac("sha256",env.JWT_SECRET).update(payload).digest(),actual=Buffer.from(signature,"base64url");if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return fail(res,401,"INVALID_TOKEN","Access token is invalid");
 let claims:{sub:string;exp:number};try{claims=JSON.parse(Buffer.from(payload,"base64url").toString()) as {sub:string;exp:number};}catch{return fail(res,401,"INVALID_TOKEN","Access token is invalid");}
 if(!claims.sub||!Number.isFinite(claims.exp)||claims.exp<Date.now())return fail(res,401,"TOKEN_EXPIRED","Access token has expired");
 const user=await User.findOne({_id:claims.sub,active:true}).select("name email organizationId role");if(!user)return fail(res,401,"SESSION_REVOKED","Account is inactive or unavailable");
 req.session={userId:String(user._id),organizationId:String(user.organizationId),role:user.role as Role,name:user.name,email:user.email};next();
});
export const permit=(...allowed:Role[])=>(req:AuthRequest,res:Response,next:NextFunction)=>{if(!req.session||!allowed.includes(req.session.role))return fail(res,403,"FORBIDDEN","Your role cannot perform this action");next();};
export const recordAudit=async(req:AuthRequest,action:string,resourceType:string,resourceId:mongoose.Types.ObjectId,details:Record<string,unknown>={})=>Audit.create({organizationId:req.session!.organizationId,actorId:req.session!.userId,action,resourceType,resourceId,details});
const duplicate=(error:unknown)=>!!error&&typeof error==="object"&&"code"in error&&(error as {code?:number}).code===11000;
const transitions:Record<string,string[]>={draft:["filed","abandoned"],filed:["under_review","registered","abandoned"],under_review:["registered","opposed","abandoned"],opposed:["registered","abandoned"],registered:["expired"],expired:[],abandoned:[]};
export const isAllowedAssetTransition=(from:string,to:string)=>from===to||(transitions[from]??[]).includes(to);
export const isValidAssetCode=(value:string)=>/^[A-Za-z0-9_-]{2,24}$/.test(value);
const router=Router();
router.post("/auth/register",asyncRoute(async(req,res)=>{
 const parsed=z.object({name:z.string().trim().min(2).max(100),email:z.string().email().max(254),password:z.string().min(10).max(128),organizationName:z.string().trim().min(2).max(120)}).safeParse(req.body);
 if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","Valid name, email, 10+ character password and organization name are required");
 const {name,email,password,organizationName}=parsed.data;const org=await Organization.create({name:organizationName,slug:organizationName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+randomBytes(3).toString("hex")});
 try{const user=await User.create({name,email:email.toLowerCase(),passwordHash:await hashPassword(password),organizationId:org._id,role:"owner"});await Audit.create({organizationId:org._id,actorId:user._id,action:"organization.created",resourceType:"organization",resourceId:org._id});res.status(201).json({token:signToken(String(user._id)),user:{id:String(user._id),name:user.name,email:user.email,role:user.role},organization:{id:String(org._id),name:org.name}});}
 catch(error){await User.deleteOne({organizationId:org._id});await Organization.deleteOne({_id:org._id});if(duplicate(error))return fail(res,409,"EMAIL_EXISTS","An account with this email already exists");throw error;}
}));
router.post("/auth/login",asyncRoute(async(req,res)=>{
 const parsed=z.object({email:z.string().email(),password:z.string().min(1).max(128)}).safeParse(req.body);if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","Valid email and password are required");
 const user=await User.findOne({email:parsed.data.email.toLowerCase(),active:true});if(!user||!await verifyPassword(parsed.data.password,user.passwordHash))return fail(res,401,"INVALID_CREDENTIALS","Email or password is incorrect");
 const org=await Organization.findById(user.organizationId).select("name slug");if(!org)return fail(res,403,"ORGANIZATION_UNAVAILABLE","Organization is unavailable");
 res.json({token:signToken(String(user._id)),user:{id:String(user._id),name:user.name,email:user.email,role:user.role},organization:{id:String(org._id),name:org.name}});
}));
router.use(authenticate);
router.get("/auth/me",asyncRoute(async(req,res)=>{const org=await Organization.findById(req.session!.organizationId).select("name slug");if(!org)return fail(res,401,"ORGANIZATION_UNAVAILABLE","Organization is unavailable");res.json({user:{id:req.session!.userId,name:req.session!.name,email:req.session!.email,role:req.session!.role},organization:org});}));
const assignableRoles=["admin","ip_manager","counsel","analyst","viewer"] as const;
router.get("/members",permit("owner","admin"),asyncRoute(async(req,res)=>{const data=await User.find({organizationId:req.session!.organizationId}).select("name email role active createdAt").sort({createdAt:1}).limit(200);res.json({data});}));
router.post("/members",permit("owner","admin"),asyncRoute(async(req,res)=>{
 const parsed=z.object({name:z.string().trim().min(2).max(100),email:z.string().email().max(254),password:z.string().min(10).max(128),role:z.enum(assignableRoles)}).safeParse(req.body);if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","Valid member name, email, password and role are required");
 try{const member=await User.create({name:parsed.data.name,email:parsed.data.email.toLowerCase(),passwordHash:await hashPassword(parsed.data.password),organizationId:req.session!.organizationId,role:parsed.data.role});await recordAudit(req,"member.created","member",member._id,{email:member.email,role:member.role});res.status(201).json({data:{id:String(member._id),name:member.name,email:member.email,role:member.role}});}
 catch(error){if(duplicate(error))return fail(res,409,"EMAIL_EXISTS","This email is already registered");throw error;}
}));
router.get("/assets",asyncRoute(async(req,res)=>{
 const parsed=z.object({page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(25),q:z.string().trim().max(100).optional(),type:z.enum(assetTypes).optional(),status:z.enum(assetStatuses).optional()}).safeParse(req.query);
 if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","Asset filters or pagination are invalid");
 const {page,limit,q,type,status}=parsed.data;const filter:Record<string,unknown>={organizationId:req.session!.organizationId};if(type)filter.type=type;if(status)filter.status=status;
 if(q){const safe=q.replace(/[^a-zA-Z0-9 _-]/g,"");if(safe)filter.$or=[{title:new RegExp(safe,"i")},{assetCode:new RegExp(safe,"i")},{ownerName:new RegExp(safe,"i")},{applicationNumber:new RegExp(safe,"i")}];}
 const [data,total]=await Promise.all([Asset.find(filter).sort({updatedAt:-1}).skip((page-1)*limit).limit(limit),Asset.countDocuments(filter)]);res.json({data,meta:{page,limit,total,pages:Math.ceil(total/limit)}});
}));
router.post("/assets",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const parsed=z.object({assetCode:z.string().trim().min(2).max(24).regex(/^[A-Za-z0-9_-]+$/),title:z.string().trim().min(2).max(180),type:z.enum(assetTypes),description:z.string().trim().max(2000).default(""),ownerName:z.string().trim().min(2).max(140),creators:z.array(z.string().trim().min(2).max(100)).max(30).default([]),businessUnit:z.string().trim().max(100).default(""),jurisdictions:z.array(z.string().trim().min(2).max(3)).max(40).default([]),applicationNumber:z.string().trim().max(100).default(""),registrationNumber:z.string().trim().max(100).default(""),filingReference:z.string().trim().max(100).default(""),filedAt:z.string().datetime().optional(),registeredAt:z.string().datetime().optional(),renewalDueAt:z.string().datetime().optional(),confidentiality:z.enum(["public","internal","confidential","restricted"]).default("internal")}).safeParse(req.body);
 if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","IP asset details are invalid");
 try{const data=parsed.data;const asset=await Asset.create({...data,assetCode:data.assetCode.toUpperCase(),organizationId:req.session!.organizationId,filedAt:data.filedAt?new Date(data.filedAt):null,registeredAt:data.registeredAt?new Date(data.registeredAt):null,renewalDueAt:data.renewalDueAt?new Date(data.renewalDueAt):null});await recordAudit(req,"asset.created","asset",asset._id,{assetCode:asset.assetCode,title:asset.title,type:asset.type});res.status(201).json({data:asset});}
 catch(error){if(duplicate(error))return fail(res,409,"ASSET_CODE_EXISTS","An IP asset with this code already exists in your organization");throw error;}
}));
router.patch("/assets/:id/status",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const parsed=z.object({status:z.enum(assetStatuses)}).safeParse(req.body);if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","Asset status is invalid");
 if(!mongoose.isValidObjectId(req.params.id))return fail(res,400,"INVALID_ID","Asset identifier is invalid");
 const asset=await Asset.findOne({_id:req.params.id,organizationId:req.session!.organizationId});if(!asset)return fail(res,404,"NOT_FOUND","IP asset not found");
 const previous=asset.status;if(!isAllowedAssetTransition(previous,parsed.data.status))return fail(res,409,"INVALID_STATUS_TRANSITION","IP asset lifecycle transition is not permitted");asset.status=parsed.data.status;await asset.save();await recordAudit(req,"asset.status_changed","asset",asset._id,{from:previous,to:asset.status});res.json({data:asset});
}));
router.get("/dashboard",asyncRoute(async(req,res)=>{
 const organizationId=req.session!.organizationId;const now=new Date(),horizon=new Date(now.getTime()+90*24*60*60*1000);
 const [total,patents,trademarks,copyrights,designs,tradeSecrets,registered,renewalsDue,recentActivity]=await Promise.all([
 Asset.countDocuments({organizationId}),Asset.countDocuments({organizationId,type:"patent"}),Asset.countDocuments({organizationId,type:"trademark"}),Asset.countDocuments({organizationId,type:"copyright"}),Asset.countDocuments({organizationId,type:"industrial_design"}),Asset.countDocuments({organizationId,type:"trade_secret"}),Asset.countDocuments({organizationId,status:"registered"}),Asset.countDocuments({organizationId,renewalDueAt:{$gte:now,$lte:horizon}}),Audit.find({organizationId}).sort({at:-1}).limit(6).select("action resourceType details at")
 ]);
 res.json({metrics:{total,patents,trademarks,copyrights,designs,tradeSecrets,registered,renewalsDue},recentActivity});
}));
router.get("/audit",permit("owner","admin","counsel"),asyncRoute(async(req,res)=>{const parsed=z.object({page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(25)}).safeParse(req.query);if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","Pagination is invalid");const {page,limit}=parsed.data;const filter={organizationId:req.session!.organizationId};const [data,total]=await Promise.all([Audit.find(filter).sort({at:-1}).skip((page-1)*limit).limit(limit),Audit.countDocuments(filter)]);res.json({data,meta:{page,limit,total,pages:Math.ceil(total/limit)}});}));
export const ipVaultRouter=router;
