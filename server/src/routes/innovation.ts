import {Router,type Request,type Response,type NextFunction} from "express";
import mongoose,{Schema} from "mongoose";
import {z} from "zod";
import {Asset,authenticate,permit,recordAudit,type AuthRequest,model} from "./ip.js";

const router=Router();
const asyncRoute=(fn:(req:AuthRequest,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{void fn(req as AuthRequest,res,next).catch(next);};
const DocketEvent=model("IPVaultProsecutionDocketEvent",new Schema({
 organizationId:{type:Schema.Types.ObjectId,required:true,index:true,immutable:true},
 eventCode:{type:String,required:true,uppercase:true,trim:true,immutable:true},
 assetId:{type:Schema.Types.ObjectId,required:true,immutable:true},
 assetCode:{type:String,required:true,immutable:true},
 assetTitle:{type:String,required:true,immutable:true},
 eventType:{type:String,enum:["filing","office_action","response_deadline","hearing","publication","grant","opposition_deadline","other"],required:true,immutable:true},
 title:{type:String,required:true,trim:true,immutable:true},
 jurisdiction:{type:String,uppercase:true,trim:true,default:"",immutable:true},
 occurredAt:{type:Date,default:null,immutable:true},
 dueAt:{type:Date,default:null,immutable:true},
 responsibleCounsel:{type:String,trim:true,default:"",immutable:true},
 evidenceReference:{type:String,trim:true,default:"",immutable:true},
 status:{type:String,enum:["open","completed","cancelled"],default:"open"},
 outcomeNote:{type:String,trim:true,default:""},
 completedAt:{type:Date,default:null},
 completedBy:{type:Schema.Types.ObjectId,default:null}
},{timestamps:true}).index({organizationId:1,eventCode:1},{unique:true}).index({organizationId:1,assetId:1,dueAt:1,status:1}).index({organizationId:1,status:1,dueAt:1}));
const Disclosure=model("IPVaultInventionDisclosure",new Schema({
 organizationId:{type:Schema.Types.ObjectId,required:true,index:true,immutable:true},
 disclosureCode:{type:String,required:true,uppercase:true,trim:true,immutable:true},
 title:{type:String,required:true,trim:true,immutable:true},
 technicalField:{type:String,required:true,trim:true,immutable:true},
 problemStatement:{type:String,required:true,trim:true,immutable:true},
 solutionSummary:{type:String,required:true,trim:true,immutable:true},
 inventors:[{type:String,trim:true,immutable:true}],
 businessUnit:{type:String,trim:true,default:"",immutable:true},
 confidentiality:{type:String,enum:["confidential","restricted"],default:"confidential",immutable:true},
 submittedBy:{type:Schema.Types.ObjectId,required:true,immutable:true},
 submittedByName:{type:String,required:true,immutable:true},
 submittedAt:{type:Date,default:null},
 status:{type:String,enum:["draft","submitted","under_review","approved","rejected","withdrawn"],default:"draft"},
 noveltyAssessment:{type:String,enum:["unknown","low","medium","high"],default:"unknown"},
 commercialPotential:{type:String,enum:["unknown","low","medium","high"],default:"unknown"},
 reviewRationale:{type:String,trim:true,default:""},
 reviewedBy:{type:Schema.Types.ObjectId,default:null},
 reviewedByName:{type:String,default:""},
 reviewedAt:{type:Date,default:null}
},{timestamps:true}).index({organizationId:1,disclosureCode:1},{unique:true}).index({organizationId:1,status:1,createdAt:-1}));
const deadlineTypes=["office_action","response_deadline","hearing","opposition_deadline"];
export const requiresDocketDeadline=(type:string)=>deadlineTypes.includes(type);
export const isAllowedDocketTransition=(from:string,to:string)=>from===to||from==="open"&&["completed","cancelled"].includes(to);
export const isAllowedDisclosureTransition=(from:string,to:string)=>from===to||({draft:["submitted","withdrawn"],submitted:["under_review","withdrawn"],under_review:["approved","rejected","withdrawn"],approved:[],rejected:[],withdrawn:[]} as Record<string,string[]>)[from]?.includes(to)===true;
export const validateDisclosureReview=(status:string,rationale:string)=>{if(!["approved","rejected"].includes(status))throw new Error("A review decision must be approved or rejected");if(rationale.trim().length<20)throw new Error("Review rationale must contain at least 20 characters");return true;};

router.use(authenticate);

// M7: jurisdiction-aware prosecution and legal deadline docket.
router.get("/prosecution/docket",asyncRoute(async(req,res)=>{
 const p=z.object({status:z.enum(["open","completed","cancelled"]).optional(),eventType:z.enum(["filing","office_action","response_deadline","hearing","publication","grant","opposition_deadline","other"]).optional(),assetId:z.string().regex(/^[a-f\\d]{24}$/i).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(50)}).safeParse(req.query);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Docket filters are invalid"}});
 const filter:Record<string,unknown>={organizationId:req.session!.organizationId};if(p.data.status)filter.status=p.data.status;if(p.data.eventType)filter.eventType=p.data.eventType;if(p.data.assetId)filter.assetId=p.data.assetId;
 const now=new Date(),horizon=new Date(now.getTime()+30*86400000);
 const [data,total,open,overdue,dueSoon]=await Promise.all([
  DocketEvent.find(filter).sort({dueAt:1,createdAt:-1}).skip((p.data.page-1)*p.data.limit).limit(p.data.limit).lean(),
  DocketEvent.countDocuments(filter),
  DocketEvent.countDocuments({organizationId:req.session!.organizationId,status:"open"}),
  DocketEvent.countDocuments({organizationId:req.session!.organizationId,status:"open",dueAt:{$lt:now}}),
  DocketEvent.countDocuments({organizationId:req.session!.organizationId,status:"open",dueAt:{$gte:now,$lte:horizon}})
 ]);
 res.json({data,meta:{page:p.data.page,limit:p.data.limit,total,pages:Math.ceil(total/p.data.limit)},metrics:{open,overdue,dueWithin30Days:dueSoon}});
}));
router.post("/prosecution/docket",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const p=z.object({eventCode:z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/),assetId:z.string().regex(/^[a-f\\d]{24}$/i),eventType:z.enum(["filing","office_action","response_deadline","hearing","publication","grant","opposition_deadline","other"]),title:z.string().trim().min(3).max(180),jurisdiction:z.string().trim().max(3).optional(),occurredAt:z.coerce.date().optional(),dueAt:z.coerce.date().optional(),responsibleCounsel:z.string().trim().max(140).optional(),evidenceReference:z.string().trim().max(500).optional()}).safeParse(req.body);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Docket event details are invalid"}});
 if(requiresDocketDeadline(p.data.eventType)&&!p.data.dueAt)return res.status(400).json({error:{code:"DEADLINE_REQUIRED",message:"This prosecution event requires a response or hearing deadline"}});
 const asset=await Asset.findOne({_id:p.data.assetId,organizationId:req.session!.organizationId});if(!asset)return res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"IP asset not found in this organization"}});
 try{
  const data=await DocketEvent.create({...p.data,eventCode:p.data.eventCode.toUpperCase(),organizationId:req.session!.organizationId,assetId:asset._id,assetCode:asset.assetCode,assetTitle:asset.title});
  await recordAudit(req,"prosecution.docket_event_created","prosecution_docket_event",data._id,{eventCode:data.eventCode,eventType:data.eventType,assetId:asset._id,dueAt:data.dueAt});
  res.status(201).json({data});
 }catch(error){if(error&&typeof error==="object"&&"code"in error&&(error as {code:number}).code===11000)return res.status(409).json({error:{code:"DOCKET_CODE_EXISTS",message:"Docket event code already exists in this organization"}});throw error;}
}));
router.patch("/prosecution/docket/:id/status",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const p=z.object({status:z.enum(["completed","cancelled"]),outcomeNote:z.string().trim().min(10).max(1500)}).safeParse(req.body);
 if(!p.success||!mongoose.isValidObjectId(req.params.id))return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Docket status, note or identifier is invalid"}});
 const data=await DocketEvent.findOne({_id:req.params.id,organizationId:req.session!.organizationId});if(!data)return res.status(404).json({error:{code:"NOT_FOUND",message:"Docket event not found"}});
 if(!isAllowedDocketTransition(data.status,p.data.status))return res.status(409).json({error:{code:"INVALID_TRANSITION",message:"Completed or cancelled docket events cannot be reopened"}});
 const previous=data.status;data.status=p.data.status;data.outcomeNote=p.data.outcomeNote;data.completedAt=new Date();data.completedBy=new mongoose.Types.ObjectId(req.session!.userId);await data.save();
 await recordAudit(req,"prosecution.docket_event_status_changed","prosecution_docket_event",data._id,{from:previous,to:data.status,outcomeNote:data.outcomeNote});
 res.json({data});
}));

// M8: confidential invention disclosure intake and independent review.
router.get("/invention-disclosures",asyncRoute(async(req,res)=>{
 const p=z.object({status:z.enum(["draft","submitted","under_review","approved","rejected","withdrawn"]).optional(),limit:z.coerce.number().int().min(1).max(100).default(50)}).safeParse(req.query);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Disclosure filters are invalid"}});
 const filter:Record<string,unknown>={organizationId:req.session!.organizationId};if(p.data.status)filter.status=p.data.status;
 const [data,total]=await Promise.all([Disclosure.find(filter).sort({createdAt:-1}).limit(p.data.limit).lean(),Disclosure.countDocuments(filter)]);
 res.json({data,meta:{limit:p.data.limit,total}});
}));
router.post("/invention-disclosures",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const p=z.object({disclosureCode:z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/),title:z.string().trim().min(3).max(180),technicalField:z.string().trim().min(2).max(120),problemStatement:z.string().trim().min(20).max(3000),solutionSummary:z.string().trim().min(30).max(5000),inventors:z.array(z.string().trim().min(2).max(100)).min(1).max(30),businessUnit:z.string().trim().max(100).optional(),confidentiality:z.enum(["confidential","restricted"]).default("confidential")}).safeParse(req.body);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invention disclosure details are invalid"}});
 try{const data=await Disclosure.create({...p.data,disclosureCode:p.data.disclosureCode.toUpperCase(),organizationId:req.session!.organizationId,submittedBy:req.session!.userId,submittedByName:req.session!.name});await recordAudit(req,"invention.disclosure_created","invention_disclosure",data._id,{disclosureCode:data.disclosureCode,title:data.title});res.status(201).json({data});}
 catch(error){if(error&&typeof error==="object"&&"code"in error&&(error as {code:number}).code===11000)return res.status(409).json({error:{code:"DISCLOSURE_CODE_EXISTS",message:"Disclosure code already exists in this organization"}});throw error;}
}));
router.patch("/invention-disclosures/:id/status",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const p=z.object({status:z.enum(["submitted","under_review","approved","rejected","withdrawn"]),reviewRationale:z.string().trim().max(2000).optional(),noveltyAssessment:z.enum(["unknown","low","medium","high"]).optional(),commercialPotential:z.enum(["unknown","low","medium","high"]).optional()}).safeParse(req.body);
 if(!p.success||!mongoose.isValidObjectId(req.params.id))return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Disclosure status or identifier is invalid"}});
 const data=await Disclosure.findOne({_id:req.params.id,organizationId:req.session!.organizationId});if(!data)return res.status(404).json({error:{code:"NOT_FOUND",message:"Invention disclosure not found"}});
 if(!isAllowedDisclosureTransition(data.status,p.data.status))return res.status(409).json({error:{code:"INVALID_TRANSITION",message:"Invention disclosure lifecycle transition is not permitted"}});
 if(["approved","rejected"].includes(p.data.status)){
  if(String(data.submittedBy)===req.session!.userId)return res.status(409).json({error:{code:"SELF_REVIEW_BLOCKED",message:"The disclosure submitter cannot approve or reject their own disclosure"}});
  try{validateDisclosureReview(p.data.status,p.data.reviewRationale??"");}catch(error){return res.status(400).json({error:{code:"REVIEW_RATIONALE_REQUIRED",message:error instanceof Error?error.message:"Review rationale is required"}});}
  data.reviewRationale=p.data.reviewRationale!.trim();data.noveltyAssessment=p.data.noveltyAssessment??"unknown";data.commercialPotential=p.data.commercialPotential??"unknown";data.reviewedBy=new mongoose.Types.ObjectId(req.session!.userId);data.reviewedByName=req.session!.name;data.reviewedAt=new Date();
 }
 if(p.data.status==="submitted")data.submittedAt=new Date();
 const previous=data.status;data.status=p.data.status;await data.save();
 await recordAudit(req,"invention.disclosure_status_changed","invention_disclosure",data._id,{from:previous,to:data.status,reviewRationale:data.reviewRationale,noveltyAssessment:data.noveltyAssessment,commercialPotential:data.commercialPotential});
 res.json({data});
}));
export const innovationRouter=router;
