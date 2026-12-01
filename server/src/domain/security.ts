import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { env } from "../config/env.js";
const scrypt = promisify(scryptCallback);
export interface AccessClaims { sub: string; organizationId: string; role: "owner"|"admin"|"ip_manager"|"counsel"|"viewer"; iat: number; exp: number }
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}
export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [scheme, salt, hash] = encoded.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
function signature(input: string): string { return createHmac("sha256", env.JWT_SECRET).update(input).digest("base64url"); }
export function createAccessToken(input: Omit<AccessClaims, "iat"|"exp">): string {
  const now = Math.floor(Date.now()/1000);
  const header = Buffer.from(JSON.stringify({alg:"HS256",typ:"JWT"})).toString("base64url");
  const payload = Buffer.from(JSON.stringify({...input,iat:now,exp:now+900})).toString("base64url");
  const body = `${header}.${payload}`;
  return `${body}.${signature(body)}`;
}
export function verifyAccessToken(token: string): AccessClaims | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const body = `${parts[0]}.${parts[1]}`;
  const expected = Buffer.from(signature(body));
  const actual = Buffer.from(parts[2] ?? "");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const claims = JSON.parse(Buffer.from(parts[1]!, "base64url").toString("utf8")) as AccessClaims;
    if (!claims.sub || !claims.organizationId || !claims.role || !claims.exp || claims.exp <= Math.floor(Date.now()/1000)) return null;
    return claims;
  } catch { return null; }
}