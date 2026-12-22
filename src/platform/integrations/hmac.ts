import { createHmac, timingSafeEqual } from "node:crypto";

export function signHmac(secret: string, body: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

export function verifyHmac(secret: string, body: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = Buffer.from(signHmac(secret, body), "hex");
  const actual = Buffer.from(signature.replace(/^sha256=/, ""), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
