import type { AccessClaims } from "../domain/security.js";
declare global { namespace Express { interface Request { auth?: AccessClaims } } }
export {};