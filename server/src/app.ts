import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { healthRouter } from "./routes/health.js";
import { identityRouter } from "./routes/identity.js";
import { assetsRouter } from "./routes/assets.js";
import { auditRouter } from "./routes/audit.js";
export const app=express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({origin:env.CLIENT_ORIGIN,credentials:true}));
app.use(express.json({limit:"1mb"}));
app.get("/api/v1",(_request,response)=>response.json({name:"IPVault API",version:"v1",status:"operational"}));
app.use("/api/v1/health",healthRouter);
app.use("/api/v1/auth",identityRouter);
app.use("/api/v1/assets",assetsRouter);
app.use("/api/v1/audit",auditRouter);
app.use((_request,response)=>response.status(404).json({error:{code:"NOT_FOUND",message:"Route not found"}}));
const errorHandler:ErrorRequestHandler=(error,_request,response,_next)=>{
 if(error?.code===11000){response.status(409).json({error:{code:"DUPLICATE_RESOURCE",message:"A record with that unique identifier already exists in this organization"}});return;}
 if(error?.name==="ValidationError"||error?.name==="CastError"){response.status(400).json({error:{code:"INVALID_RESOURCE",message:"The submitted record is invalid"}});return;}
 console.error("Unhandled API error",error);
 response.status(500).json({error:{code:"INTERNAL_ERROR",message:"An unexpected error occurred"}});
};
app.use(errorHandler);