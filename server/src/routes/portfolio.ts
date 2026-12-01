import {Router,type Request,type Response,type NextFunction} from "express";
import mongoose,{Schema} from "mongoose";
import {z} from "zod";
import {authenticate,permit,recordAudit,type AuthRequest,model} from "./ip.js";
import {scorePortfolioAsset,validatePortfolioDecision} from "../portfolio.js";
const router=Router();
const asyncRoute=(fn:(req:AuthRequest,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{void fn(req as AuthRequest,res,next).catch(next);};
const Asset=mongoose.model("IPVaultAsset");
const Agreement=mongoose.model("IPVaultLicenceAgreement");
const Matter=mongoose.model("IPVaultLegalMatter");
const Review=model("IPVaultPortfolioReview",new Schema({organizationId:{type:Schema.Types.ObjectId,required:true,index:true,immutable:true},code:{type:String,required:true,uppercase:true},title:{type:String,required:true,trim:true},scope:{type:String,required:true,trim:true},dueAt:{type:Date,required:true},status:{type:String,enum:["draft","active","completed","cancelled"],default:"draft"},entries:[{assetId:{type:Schema.Types.ObjectId,required:true},assetCode:{type:String,required:true},assetTitle:{type:String,required:true},decision:{type:String,enum:["pending","retain","monetize","strengthen","abandon"],default:"pending"},rationale:{type:String,default:""},decidedBy:{type:Schema.Types.ObjectId},decidedAt:{type:Date}}],completedAt:{type:Date},createdBy:{type:Schema.Types.ObjectId,required:true,immutable:true}},{timestamps:true}).index({organizationId:1,code:1},{unique:true}).index({organizationId:1,status:1,dueAt:1}));
const ReviewEvent=model("IPVaultPortfolioReviewEvent",new Schema({organizationId:{type:Schema.Types.ObjectId,required:true,index:true,immutable:true},reviewId:{type:Schema.Types.ObjectId,required:true,immutable:true},assetId:{type:Schema.Types.ObjectId},action:{type:String,required:true,immutable:true},fromStatus:{type:String},toStatus:{type:String},decision:{type:String},rationale:{type:String,default:"",immutable:true},actorId:{type:Schema.Types.ObjectId,required:true,immutable:true},at:{type:Date,default:Date.now,immutable:true}},{versionKey:false,strict:true}));
router.use(authenticate);
router.get("/portfolio/intelligence",asyncRoute(async(req,res)=>{
 const org=req.session!.organizationId;
 const [assets,agreements,matters]=await Promise.all([
  Asset.find({organizationId:org}).select("assetCode title type status jurisdictions renewalDueAt confidentiality").lean(),
  Agreement.find({organizationId:org,status:"active"}).select("assetIds").lean(),
  Matter.find({organizationId:org,status:{$ne:"closed"}}).select("assetIds severity").lean()
 ]);
 const now=Date.now();
 const data=assets.map((asset:any)=>{
  const activeLicenceCount=agreements.filter((a:any)=>a.assetIds.some((id:any)=>String(id)===String(asset._id))).length;
  const relatedMatters=matters.filter((m:any)=>m.assetIds.some((id:any)=>String(id)===String(asset._id)));
  const renewalDays=asset.renewalDueAt?Math.ceil((new Date(asset.renewalDueAt).getTime()-now)/86400000):undefined;
  const health=scorePortfolioAsset({status:asset.status,renewalDays,jurisdictionCount:asset.jurisdictions?.length??0,activeLicenceCount,openMatterCount:relatedMatters.length,maxMatterSeverity:relatedMatters.reduce((max:number,m:any)=>Math.max(max,m.severity),0)});
  return {...asset,health,activeLicenceCount,openMatterCount:relatedMatters.length,renewalDays};
 }).sort((a:any,b:any)=>a.health.score-b.health.score);
 const counts={strong:data.filter((a:any)=>a.health.band==="strong").length,stable:data.filter((a:any)=>a.health.band==="stable").length,watch:data.filter((a:any)=>a.health.band==="watch").length,critical:data.filter((a:any)=>a.health.band==="critical").length};
 res.json({data,summary:{total:data.length,...counts,averageHealthScore:data.length?Math.round(data.reduce((sum:number,a:any)=>sum+a.health.score,0)/data.length):0},generatedAt:new Date()});
}));
router.get("/portfolio-reviews",asyncRoute(async(req,res)=>{
 const filter:Record<string,unknown>={organizationId:req.session!.organizationId};
 if(typeof req.query.status==="string"&&["draft","active","completed","cancelled"].includes(req.query.status))filter.status=req.query.status;
 const data=await Review.find(filter).sort({dueAt:1}).limit(200).populate("createdBy","name");
 res.json({data});
}));
router.post("/portfolio-reviews",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const parsed=z.object({code:z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/),title:z.string().trim().min(5).max(160),scope:z.string().trim().min(10).max(2000),dueAt:z.coerce.date(),assetIds:z.array(z.string().regex(/^[a-f\\d]{24}$/i)).min(1).max(200)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Portfolio review details are invalid"}});
 const ids=[...new Set(parsed.data.assetIds)];if(ids.length!==parsed.data.assetIds.length)return res.status(400).json({error:{code:"DUPLICATE_ASSET","message":"Each asset may appear only once in a review"}});
 const assets=await Asset.find({_id:{$in:ids},organizationId:req.session!.organizationId}).select("assetCode title");
 if(assets.length!==ids.length)return res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"One or more selected assets are not in this organization"}});
 const review=await Review.create({organizationId:req.session!.organizationId,code:parsed.data.code.toUpperCase(),title:parsed.data.title,scope:parsed.data.scope,dueAt:parsed.data.dueAt,entries:assets.map((a:any)=>({assetId:a._id,assetCode:a.assetCode,assetTitle:a.title,decision:"pending"})),status:"draft",createdBy:req.session!.userId});
 await ReviewEvent.create({organizationId:req.session!.organizationId,reviewId:review._id,action:"created",toStatus:"draft",actorId:req.session!.userId});
 await recordAudit(req,"portfolio_review.created","portfolio_review",review._id,{code:review.code,assetCount:assets.length});
 res.status(201).json({data:review});
}));
router.patch("/portfolio-reviews/:id/status",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const parsed=z.object({status:z.enum(["active","completed","cancelled"])}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Portfolio review status is invalid"}});
 const review=await Review.findOne({_id:req.params.id,organizationId:req.session!.organizationId});
 if(!review)return res.status(404).json({error:{code:"REVIEW_NOT_FOUND",message:"Portfolio review not found"}});
 const next=parsed.data.status,allowed:Record<string,string[]>={draft:["active","cancelled"],active:["completed","cancelled"],completed:[],cancelled:[]};
 if(!(allowed[review.status]??[]).includes(next))return res.status(409).json({error:{code:"INVALID_REVIEW_TRANSITION",message:"Portfolio review lifecycle transition is not permitted"}});
 if(next==="completed"&&review.entries.some((entry:any)=>entry.decision==="pending"))return res.status(409).json({error:{code:"REVIEW_DECISIONS_PENDING",message:"Every asset must have a documented decision before completion"}});
 const previous=review.status;review.status=next;if(next==="completed")review.completedAt=new Date();await review.save();
 await ReviewEvent.create({organizationId:req.session!.organizationId,reviewId:review._id,action:"status_changed",fromStatus:previous,toStatus:next,actorId:req.session!.userId});
 await recordAudit(req,"portfolio_review.status_changed","portfolio_review",review._id,{from:previous,to:next});
 res.json({data:review});
}));
router.patch("/portfolio-reviews/:id/entries/:assetId",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const parsed=z.object({decision:z.enum(["retain","monetize","strengthen","abandon"]),rationale:z.string().trim().min(10).max(2000)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Asset decision and rationale are invalid"}});
 const review=await Review.findOne({_id:req.params.id,organizationId:req.session!.organizationId});
 if(!review)return res.status(404).json({error:{code:"REVIEW_NOT_FOUND",message:"Portfolio review not found"}});
 if(!["draft","active"].includes(review.status))return res.status(409).json({error:{code:"REVIEW_LOCKED",message:"Only draft or active reviews can be edited"}});
 const entry=review.entries.find((item:any)=>String(item.assetId)===req.params.assetId) as any;
 if(!entry)return res.status(404).json({error:{code:"REVIEW_ASSET_NOT_FOUND",message:"Asset is not part of this review"}});
 try{validatePortfolioDecision(parsed.data.decision,parsed.data.rationale);}catch(error){return res.status(400).json({error:{code:"INVALID_DECISION",message:error instanceof Error?error.message:"Decision is invalid"}});}
 entry.decision=parsed.data.decision;entry.rationale=parsed.data.rationale;entry.decidedBy=new mongoose.Types.ObjectId(req.session!.userId);entry.decidedAt=new Date();await review.save();
 await ReviewEvent.create({organizationId:req.session!.organizationId,reviewId:review._id,assetId:entry.assetId,action:"asset_decided",decision:entry.decision,rationale:entry.rationale,actorId:req.session!.userId});
 await recordAudit(req,"portfolio_review.asset_decided","portfolio_review",review._id,{assetId:String(entry.assetId),decision:entry.decision});
 res.json({data:review});
}));
router.get("/portfolio-reviews/:id/events",asyncRoute(async(req,res)=>{
 const review=await Review.findOne({_id:req.params.id,organizationId:req.session!.organizationId}).select("_id");
 if(!review)return res.status(404).json({error:{code:"REVIEW_NOT_FOUND",message:"Portfolio review not found"}});
 const data=await ReviewEvent.find({organizationId:req.session!.organizationId,reviewId:review._id}).sort({at:1}).limit(1000);
 res.json({data});
}));
export const portfolioRouter=router;
