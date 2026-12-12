import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Atsitiktinis pakvietimo žetonas (256 bitai). */
export function generateToken() {
  return randomBytes(32).toString("base64url");
}

/** Duomenų bazėje saugoma tik žetono maiša. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
