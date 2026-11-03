import assert from "node:assert/strict";
import test from "node:test";

import { validateAttachmentFile } from "../src/models/attachments/file-validation";

const pdf = new TextEncoder().encode("%PDF-1.7\nbody\n%%EOF");
const png = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...new Array(13).fill(0), 0, 0, 0, 0,
  0, 0, 0, 1, 0x49, 0x44, 0x41, 0x54, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0,
]);
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0x00, 0xff, 0xd9]);

test("accepts the supported signatures and exact 10 MB limit", () => {
  assert.deepEqual(validateAttachmentFile(pdf, "application/pdf"), {
    valid: true,
    mimeType: "application/pdf",
  });
  assert.equal(validateAttachmentFile(png, "image/png").valid, true);
  assert.equal(validateAttachmentFile(jpeg, "image/jpeg").valid, true);

  const exactLimit = new Uint8Array(10 * 1024 * 1024);
  exactLimit.set(pdf);
  assert.equal(validateAttachmentFile(exactLimit, "application/pdf").valid, true);
});

test("rejects empty, oversized, unsupported and spoofed files", () => {
  assert.deepEqual(validateAttachmentFile(new Uint8Array(), "application/pdf"), {
    valid: false,
    reason: "empty",
  });
  assert.deepEqual(validateAttachmentFile(new Uint8Array(10 * 1024 * 1024 + 1), "application/pdf"), {
    valid: false,
    reason: "too_large",
  });
  assert.deepEqual(validateAttachmentFile(pdf, "text/plain"), {
    valid: false,
    reason: "unsupported_type",
  });
  assert.deepEqual(validateAttachmentFile(pdf, "image/png"), {
    valid: false,
    reason: "signature_mismatch",
  });
  assert.deepEqual(validateAttachmentFile(new TextEncoder().encode("%PDF-1.7"), "application/pdf"), {
    valid: false,
    reason: "signature_mismatch",
  });
  assert.deepEqual(validateAttachmentFile(png.subarray(0, -2), "image/png"), {
    valid: false,
    reason: "signature_mismatch",
  });
  assert.deepEqual(validateAttachmentFile(jpeg.subarray(0, -2), "image/jpeg"), {
    valid: false,
    reason: "signature_mismatch",
  });
});

test("does not accept inherited MIME names or a fake PNG end chunk", () => {
  assert.deepEqual(validateAttachmentFile(pdf, "toString"), {
    valid: false,
    reason: "unsupported_type",
  });
  const fakePngEnd = Uint8Array.from([
    ...png.subarray(0, 8), 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44,
  ]);
  assert.deepEqual(validateAttachmentFile(fakePngEnd, "image/png"), {
    valid: false,
    reason: "signature_mismatch",
  });
});
