import { Router } from "express";
import { Types } from "mongoose";
import { asyncHandler } from "../middleware/async-handler.js";
import { allowRoles,authenticate } from "../middleware/auth.js";
import { AuditEvent } from "../models/index.js";
const router=Router();
router.use(authenticate,allowRoles("owner","admin","counsel"));
router.get("/",asyncHandler(async(req,res)=>{
 const page=Math.max(1,Number(req.query.page)||1);const limit=Math.min(100,Math.max(1,Number(req.query.limit)||25));const organizationId=new Types.ObjectId(req.auth!.organizationId);
 const [items,total]=await Promise.all([AuditEvent.find({organizationId}).sort({occurredAt:-1}).skip((page-1)*limit).limit(limit).lean(),AuditEvent.countDocuments({organizationId})]);
 res.json({items,page,limit,total,totalPages:Math.ceil(total/limit)});
}));
export const auditRouter=router;