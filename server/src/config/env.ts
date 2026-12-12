import "dotenv/config";
import {z} from "zod";

const DEVELOPMENT_JWT_SECRET="ipvault-development-secret-change-me";
const schema=z.object({
 NODE_ENV:z.enum(["development","test","production"]).default("development"),
 PORT:z.coerce.number().int().min(1).max(65535).default(4100),
 CLIENT_ORIGIN:z.string().url().default("http://localhost:5174"),
 MONGODB_URI:z.string().min(1).default("mongodb://127.0.0.1:27017/ipvault"),
 LOG_LEVEL:z.enum(["fatal","error","warn","info","debug"]).default("info"),
 JWT_SECRET:z.string().min(32).default(DEVELOPMENT_JWT_SECRET)
}).superRefine((value,context)=>{
 if(value.NODE_ENV!=="production")return;
 const secret=value.JWT_SECRET;
 const looksLikePlaceholder=/^(?:replace|change|your|example|placeholder|development|default)(?:[-_\s]|$)/i.test(secret)
  ||/(?:change[-_ ]?me|replace[-_ ]?me|your[-_ ]?secret|placeholder|example[-_ ]?secret)/i.test(secret);
 if(secret===DEVELOPMENT_JWT_SECRET||looksLikePlaceholder){
  context.addIssue({code:z.ZodIssueCode.custom,path:["JWT_SECRET"],message:"Production requires a unique high-entropy JWT_SECRET; development defaults and placeholder values are not allowed"});
 }
});

export function parseEnv(input:NodeJS.ProcessEnv){
 return schema.parse(input);
}

const parsed=schema.safeParse(process.env);
if(!parsed.success){
 console.error("Invalid environment configuration",parsed.error.flatten().fieldErrors);
 process.exit(1);
}
export const env=parsed.data;
