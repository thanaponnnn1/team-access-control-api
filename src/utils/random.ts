import crypto from "crypto";

export function generateSecureToken(size = 32): string {
  return crypto.randomBytes(size).toString("hex");
}