import {Router,type Request,type Response,type NextFunction} from "express";
import mongoose,{Schema} from "mongoose";
import {z} from "zod";
import {Asset,authenticate,permit,recordAudit,type AuthRequest,model} from "./ip.js";

const router=Router();
const asyncRoute=(fn:(req:AuthRequest,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{void fn(req as AuthRequest,res,next).catch(next);};
const Transfer=model("IPVaultOwnershipTransfer",new Schema({
 organizationId:{type:Schema.Types.ObjectId,required:true,index:true,immutable:true},
 transferCode:{type:String,required:true,uppercase:true,trim:true,immutable:true},
 assetId:{type:Schema.Types.ObjectId,required:true,immutable:true},
 assetCode:{type:String,required:true,immutable:true},
 assetTitle:{type:String,required:true,immutable:true},
 fromOwner:{type:String,required:true,trim:true,immutable:true},
 toOwner:{type:String,required:true,trim:true,immutable:true},
 instrumentReference:{type:String,required:true,trim:true,immutable:true},
 effectiveAt:{type:Date,required:true,immutable:true},
 evidenceReference:{type:String,required:true,trim:true,immutable:true},
 rationale:{type:String,required:true,trim:true,immutable:true},
 proposedBy:{type:Schema.Types.ObjectId,required:true,immutable:true},
 proposedByName:{type:String,required:true,immutable:true},
 status:{type:String,enum:["proposed","recorded","rejected"],default:"proposed"},
 decisionNote:{type:String,trim:true,default:""},
 reviewedBy:{type:Schema.Types.ObjectId,default:null},
 reviewedByName:{type:String,default:""},
 reviewedAt:{type:Date,default:null}
},{timestamps:true}).index({organizationId:1,transferCode:1},{unique:true}).index({organizationId:1,assetId:1,effectiveAt:1}).index({organizationId:1,assetId:1,status:1}).index({organizationId:1,assetId:1},{unique:true,partialFilterExpression:{status:"proposed"}}));
const Evidence=model("IPVaultEvidenceRecord",new Schema({
 organizationId:{type:Schema.Types.ObjectId,required:true,index:true,immutable:true},
 evidenceCode:{type:String,required:true,uppercase:true,trim:true,immutable:true},
 assetId:{type:Schema.Types.ObjectId,required:true,immutable:true},
 assetCode:{type:String,required:true,immutable:true},
 assetTitle:{type:String,required:true,immutable:true},
 category:{type:String,enum:["filing","registration","assignment","licence","legal_opinion","correspondence","renewal","technical","other"],required:true,immutable:true},
 title:{type:String,required:true,trim:true,immutable:true},
 externalReference:{type:String,required:true,trim:true,immutable:true},
 mimeType:{type:String,enum:["application/pdf","image/jpeg","image/png","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],required:true,immutable:true},
 sizeBytes:{type:Number,required:true,min:1,max:26214400,immutable:true},
 sha256:{type:String,required:true,lowercase:true,immutable:true},
 version:{type:Number,required:true,min:1,immutable:true},
 confidentiality:{type:String,enum:["internal","confidential","restricted"],default:"confidential",immutable:true},
 validFrom:{type:Date,default:null,immutable:true},
 expiresAt:{type:Date,default:null,immutable:true},
 supersedesId:{type:Schema.Types.ObjectId,default:null,immutable:true},
 createdBy:{type:Schema.Types.ObjectId,required:true,immutable:true},
 status:{type:String,enum:["active","superseded"],default:"active"}
},{timestamps:true}).index({organizationId:1,evidenceCode:1,version:1},{unique:true}).index({organizationId:1,assetId:1,createdAt:-1}).index({organizationId:1,status:1,expiresAt:1}));
export const isValidEvidenceReference=(value:string)=>/^(vault:\/\/|https:\/\/)[^\s<>]{6,490}$/i.test(value)&&!/[\u0000-\u001f]/.test(value);
export const isValidSha256=(value:string)=>/^[a-f0-9]{64}$/i.test(value);
export const isValidOwnershipDecision=(from:string,to:string,actorId:string,proposerId:string)=>from==="proposed"&&["recorded","rejected"].includes(to)&&actorId!==proposerId;

router.use(authenticate);

// M9 — auditable chain-of-title proposals. A transfer changes the asset owner only after independent review.
router.get("/ownership/transfers",asyncRoute(async(req,res)=>{
 const p=z.object({assetId:z.string().regex(/^[a-f\d]{24}$/i).optional(),status:z.enum(["proposed","recorded","rejected"]).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(25)}).safeParse(req.query);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Ownership transfer filters are invalid"}});
 const filter:Record<string,unknown>={organizationId:req.session!.organizationId};if(p.data.assetId)filter.assetId=p.data.assetId;if(p.data.status)filter.status=p.data.status;
 const [data,total]=await Promise.all([Transfer.find(filter).sort({effectiveAt:-1,createdAt:-1}).skip((p.data.page-1)*p.data.limit).limit(p.data.limit).lean(),Transfer.countDocuments(filter)]);
 res.json({data,meta:{page:p.data.page,limit:p.data.limit,total,pages:Math.ceil(total/p.data.limit)}});
}));
router.get("/ownership/transfers/:assetId/chain",asyncRoute(async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.assetId))return res.status(400).json({error:{code:"INVALID_ID",message:"Asset identifier is invalid"}});
 const asset=await Asset.findOne({_id:req.params.assetId,organizationId:req.session!.organizationId}).select("assetCode title ownerName");
 if(!asset)return res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"IP asset not found in this organization"}});
 const events=await Transfer.find({organizationId:req.session!.organizationId,assetId:asset._id,status:"recorded"}).sort({effectiveAt:1,createdAt:1}).lean();
 res.json({asset:{id:String(asset._id),assetCode:asset.assetCode,title:asset.title,currentOwner:asset.ownerName},data:events});
}));
router.post("/ownership/transfers",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const p=z.object({transferCode:z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/),assetId:z.string().regex(/^[a-f\d]{24}$/i),fromOwner:z.string().trim().min(2).max(140),toOwner:z.string().trim().min(2).max(140),instrumentReference:z.string().trim().min(4).max(300),effectiveAt:z.coerce.date(),evidenceReference:z.string().trim().min(8).max(500).refine(isValidEvidenceReference),rationale:z.string().trim().min(20).max(1500)}).safeParse(req.body);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Transfer details or secure evidence reference are invalid"}});
 if(p.data.fromOwner.toLowerCase()===p.data.toOwner.toLowerCase())return res.status(400).json({error:{code:"SAME_OWNER",message:"Transferor and transferee must be different"}});
 const asset=await Asset.findOne({_id:p.data.assetId,organizationId:req.session!.organizationId});if(!asset)return res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"IP asset not found in this organization"}});
 if(asset.ownerName.toLowerCase()!==p.data.fromOwner.toLowerCase())return res.status(409).json({error:{code:"OWNER_MISMATCH",message:"Transferor must match the asset's currently recorded owner"}});
 if(await Transfer.exists({organizationId:req.session!.organizationId,assetId:asset._id,status:"proposed"}))return res.status(409).json({error:{code:"TRANSFER_PENDING",message:"Resolve the pending ownership proposal before creating another"}});
 try{
  const data=await Transfer.create({...p.data,fromOwner:asset.ownerName,transferCode:p.data.transferCode.toUpperCase(),organizationId:req.session!.organizationId,assetId:asset._id,assetCode:asset.assetCode,assetTitle:asset.title,proposedBy:req.session!.userId,proposedByName:req.session!.name});
  await recordAudit(req,"ownership.transfer_proposed","ownership_transfer",data._id,{transferCode:data.transferCode,assetCode:asset.assetCode,fromOwner:data.fromOwner,toOwner:data.toOwner});
  res.status(201).json({data});
 }catch(error){if(error&&typeof error==="object"&&"code"in error&&(error as {code:number}).code===11000)return res.status(409).json({error:{code:"TRANSFER_CODE_EXISTS",message:"Transfer code already exists in this organization"}});throw error;}
}));
router.patch("/ownership/transfers/:id/decision",permit("owner","admin","counsel"),asyncRoute(async(req,res)=>{
 const p=z.object({status:z.enum(["recorded","rejected"]),decisionNote:z.string().trim().min(20).max(1500)}).safeParse(req.body);
 if(!p.success||!mongoose.isValidObjectId(req.params.id))return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Decision or transfer identifier is invalid"}});
 const transfer=await Transfer.findOne({_id:req.params.id,organizationId:req.session!.organizationId});if(!transfer)return res.status(404).json({error:{code:"NOT_FOUND",message:"Ownership proposal not found"}});
 if(!isValidOwnershipDecision(transfer.status,p.data.status,req.session!.userId,String(transfer.proposedBy)))return res.status(409).json({error:{code:"INVALID_DECISION",message:"Only a different reviewer may decide a pending ownership proposal"}});
 if(p.data.status==="recorded"){
  const updated=await Asset.findOneAndUpdate({_id:transfer.assetId,organizationId:req.session!.organizationId,ownerName:transfer.fromOwner},{$set:{ownerName:transfer.toOwner}},{new:true});
  if(!updated)return res.status(409).json({error:{code:"OWNER_CHANGED",message:"Current asset owner changed; this transfer can no longer be recorded"}});
 }
 transfer.status=p.data.status;transfer.decisionNote=p.data.decisionNote;transfer.reviewedBy=new mongoose.Types.ObjectId(req.session!.userId);transfer.reviewedByName=req.session!.name;transfer.reviewedAt=new Date();await transfer.save();
 await recordAudit(req,p.data.status==="recorded"?"ownership.transfer_recorded":"ownership.transfer_rejected","ownership_transfer",transfer._id,{transferCode:transfer.transferCode,assetCode:transfer.assetCode,fromOwner:transfer.fromOwner,toOwner:transfer.toOwner,decisionNote:transfer.decisionNote});
 res.json({data:transfer});
}));

// M10 — immutable evidence metadata with controlled versions; file bytes remain in an external approved vault.
router.get("/evidence/register",asyncRoute(async(req,res)=>{
 const p=z.object({assetId:z.string().regex(/^[a-f\d]{24}$/i).optional(),status:z.enum(["active","superseded"]).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(25)}).safeParse(req.query);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Evidence filters are invalid"}});
 const filter:Record<string,unknown>={organizationId:req.session!.organizationId};if(p.data.assetId)filter.assetId=p.data.assetId;if(p.data.status)filter.status=p.data.status;
 const [data,total]=await Promise.all([Evidence.find(filter).sort({createdAt:-1}).skip((p.data.page-1)*p.data.limit).limit(p.data.limit).lean(),Evidence.countDocuments(filter)]);
 res.json({data,meta:{page:p.data.page,limit:p.data.limit,total,pages:Math.ceil(total/p.data.limit)}});
}));
router.post("/evidence/register",permit("owner","admin","ip_manager","counsel"),asyncRoute(async(req,res)=>{
 const p=z.object({evidenceCode:z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/),assetId:z.string().regex(/^[a-f\d]{24}$/i),category:z.enum(["filing","registration","assignment","licence","legal_opinion","correspondence","renewal","technical","other"]),title:z.string().trim().min(3).max(180),externalReference:z.string().trim().min(8).max(500).refine(isValidEvidenceReference),mimeType:z.enum(["application/pdf","image/jpeg","image/png","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]),sizeBytes:z.coerce.number().int().min(1).max(26214400),sha256:z.string().regex(/^[a-f\d]{64}$/i),version:z.coerce.number().int().min(1).max(1000),confidentiality:z.enum(["internal","confidential","restricted"]).default("confidential"),validFrom:z.coerce.date().optional(),expiresAt:z.coerce.date().optional()}).safeParse(req.body);
 if(!p.success)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Evidence metadata or secure external reference is invalid"}});
 if(p.data.validFrom&&p.data.expiresAt&&p.data.expiresAt<p.data.validFrom)return res.status(400).json({error:{code:"INVALID_VALIDITY_RANGE",message:"Evidence expiry must not precede its validity date"}});
 const asset=await Asset.findOne({_id:p.data.assetId,organizationId:req.session!.organizationId});if(!asset)return res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"IP asset not found in this organization"}});
 const latest=await Evidence.findOne({organizationId:req.session!.organizationId,evidenceCode:p.data.evidenceCode.toUpperCase()}).sort({version:-1});
 if((!latest&&p.data.version!==1)||(latest&&p.data.version!==latest.version+1))return res.status(409).json({error:{code:"INVALID_EVIDENCE_VERSION",message:"First evidence version must be 1 and each new version must increment the latest version by one"}});
 if(latest&&String(latest.assetId)!==String(asset._id))return res.status(409).json({error:{code:"EVIDENCE_ASSET_MISMATCH",message:"Evidence code cannot be reassigned to another IP asset"}});
 try{
  const data=await Evidence.create({...p.data,evidenceCode:p.data.evidenceCode.toUpperCase(),organizationId:req.session!.organizationId,assetId:asset._id,assetCode:asset.assetCode,assetTitle:asset.title,sha256:p.data.sha256.toLowerCase(),validFrom:p.data.validFrom??null,expiresAt:p.data.expiresAt??null,supersedesId:latest?._id??null,createdBy:req.session!.userId});
  if(latest){latest.status="superseded";await latest.save();}
  await recordAudit(req,"evidence.version_registered","ip_evidence",data._id,{evidenceCode:data.evidenceCode,version:data.version,assetCode:asset.assetCode,sha256:data.sha256});
  res.status(201).json({data});
 }catch(error){if(error&&typeof error==="object"&&"code"in error&&(error as {code:number}).code===11000)return res.status(409).json({error:{code:"EVIDENCE_VERSION_EXISTS",message:"Evidence version already exists"}});throw error;}
}));
export const governanceRouter=router;
