import { Router } from "express";
import { z } from "zod";
import { Types } from "mongoose";
import { asyncHandler } from "../middleware/async-handler.js";
import { allowRoles,authenticate } from "../middleware/auth.js";
import { AuditEvent,IpAsset } from "../models/index.js";
const router=Router();
const assetSchema=z.object({assetCode:z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/),name:z.string().trim().min(2).max(180),type:z.enum(["patent","trademark","copyright","trade_secret","industrial_design","other"]),status:z.enum(["draft","filed","under_review","registered","granted","expired","abandoned","confidential"]).optional(),jurisdiction:z.string().trim().min(2).max(12),applicationNumber:z.string().trim().max(100).optional(),registrationNumber:z.string().trim().max(100).optional(),ownerName:z.string().trim().min(2).max(160),ownerType:z.enum(["organization","individual","joint"]).optional(),inventorOrCreator:z.string().trim().max(500).optional(),filingDate:z.coerce.date().optional(),expiryDate:z.coerce.date().optional(),description:z.string().trim().max(4000).optional()});
const filterSchema=z.object({page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(20),type:z.enum(["patent","trademark","copyright","trade_secret","industrial_design","other"]).optional(),status:z.enum(["draft","filed","under_review","registered","granted","expired","abandoned","confidential"]).optional(),q:z.string().trim().max(100).optional()});
router.use(authenticate);
router.get("/",asyncHandler(async(req,res)=>{
 const parsed=filterSchema.safeParse(req.query);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid asset filters"}});return;}
 const {page,limit,type,status,q}=parsed.data;const filter:any={organizationId:new Types.ObjectId(req.auth!.organizationId)};
 if(type)filter.type=type;if(status)filter.status=status;
 if(q){const escaped=q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");filter.$or=[{name:{$regex:escaped,$options:"i"}},{assetCode:{$regex:escaped,$options:"i"}},{ownerName:{$regex:escaped,$options:"i"}},{jurisdiction:{$regex:escaped,$options:"i"}}];}
 const [items,total]=await Promise.all([IpAsset.find(filter).sort({updatedAt:-1}).skip((page-1)*limit).limit(limit).lean(),IpAsset.countDocuments(filter)]);
 res.json({items,page,limit,total,totalPages:Math.ceil(total/limit)});
}));
router.post("/",allowRoles("owner","admin","ip_manager","counsel"),asyncHandler(async(req,res)=>{
 const parsed=assetSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Invalid IP asset details",details:parsed.error.flatten().fieldErrors}});return;}
 const data=parsed.data;if(data.filingDate&&data.expiryDate&&data.expiryDate<data.filingDate){res.status(400).json({error:{code:"INVALID_DATE_RANGE",message:"Expiry date cannot precede filing date"}});return;}
 const organizationId=new Types.ObjectId(req.auth!.organizationId);const asset=await IpAsset.create({...data,organizationId,createdBy:req.auth!.sub,updatedBy:req.auth!.sub});
 await AuditEvent.create({organizationId,actorId:req.auth!.sub,action:"ip_asset.created",entityType:"ip_asset",entityId:asset._id.toString(),metadata:{assetCode:asset.assetCode,type:asset.type}});
 res.status(201).json({item:asset});
}));
router.get("/:id",asyncHandler(async(req,res)=>{
 const assetId=String(req.params.id??"");
 if(!Types.ObjectId.isValid(assetId)){res.status(400).json({error:{code:"INVALID_ID",message:"Asset ID is invalid"}});return;}
 const item=await IpAsset.findOne({_id:assetId,organizationId:req.auth!.organizationId}).lean();
 if(!item){res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"IP asset was not found"}});return;}res.json({item});
}));
router.patch("/:id",allowRoles("owner","admin","ip_manager","counsel"),asyncHandler(async(req,res)=>{
 const assetId=String(req.params.id??"");
 if(!Types.ObjectId.isValid(assetId)){res.status(400).json({error:{code:"INVALID_ID",message:"Asset ID is invalid"}});return;}
 const parsed=assetSchema.partial().omit({assetCode:true}).safeParse(req.body);if(!parsed.success||Object.keys(parsed.data??{}).length===0){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide valid asset fields to update"}});return;}
 const organizationId=new Types.ObjectId(req.auth!.organizationId);const item=await IpAsset.findOneAndUpdate({_id:assetId,organizationId},{$set:{...parsed.data,updatedBy:req.auth!.sub}},{new:true,runValidators:true});
 if(!item){res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"IP asset was not found"}});return;}
 await AuditEvent.create({organizationId,actorId:req.auth!.sub,action:"ip_asset.updated",entityType:"ip_asset",entityId:item._id.toString(),metadata:{fields:Object.keys(parsed.data)}});
 res.json({item});
}));
router.delete("/:id",allowRoles("owner","admin"),asyncHandler(async(req,res)=>{
 const assetId=String(req.params.id??"");
 if(!Types.ObjectId.isValid(assetId)){res.status(400).json({error:{code:"INVALID_ID",message:"Asset ID is invalid"}});return;}
 const organizationId=new Types.ObjectId(req.auth!.organizationId);const item=await IpAsset.findOneAndDelete({_id:assetId,organizationId});
 if(!item){res.status(404).json({error:{code:"ASSET_NOT_FOUND",message:"IP asset was not found"}});return;}
 await AuditEvent.create({organizationId,actorId:req.auth!.sub,action:"ip_asset.deleted",entityType:"ip_asset",entityId:item._id.toString(),metadata:{assetCode:item.assetCode}});
 res.status(204).send();
}));
export const assetsRouter=router;