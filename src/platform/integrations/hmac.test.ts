import { expect, test } from "bun:test";
import { signHmac, verifyHmac } from "./hmac";

test("verifyHmac accepts a correct signature and rejects other values", () => {
  const sig = signHmac("s3", "body");
  expect(verifyHmac("s3", "body", sig)).toBe(true);
  expect(verifyHmac("s3", "body", `sha256=${sig}`)).toBe(true);
  expect(verifyHmac("s3", "other", sig)).toBe(false);
  expect(verifyHmac("s3", "body", null)).toBe(false);
  expect(verifyHmac("s3", "body", "zz")).toBe(false);
});
