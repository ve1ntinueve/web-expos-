import crypto from "crypto";

export function generateToken(length = 8): string {
  // Kurzer, URL-freundlicher Zufalls-Token (keine IDs im Klartext sichtbar).
  return crypto.randomBytes(length).toString("base64url").slice(0, length);
}
