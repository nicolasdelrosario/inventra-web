import assert from "node:assert/strict";
import test from "node:test";

import { GetObjectCommand, type S3Client } from "@aws-sdk/client-s3";

Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_URL: "postgres://test.invalid/test",
  JWT_SECRET: "test-only-not-a-secret",
  NEXT_PUBLIC_API_URL: "http://localhost",
});
for (const name of ["S3_BUCKET", "S3_ALLOWED_BUCKETS", "S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]) delete process.env[name];

const { isValidS3Endpoint } = await import("../src/env.mjs");
const { createS3Storage } = await import("../src/server/storage/s3");

test("reads private objects from current and historical buckets", async () => {
  const commands: unknown[] = [];
  const fake = {
    async send(command: unknown) {
      commands.push(command);
      return { ContentLength: 3, Body: (async function* () { yield new Uint8Array([1, 2]); yield new Uint8Array([3]); })() };
    },
  } as unknown as S3Client;
  const storage = createS3Storage(fake, { currentBucket: "private-bucket", allowedBuckets: ["retired-bucket"] });

  assert.deepEqual(Object.keys(storage), ["get"]);
  assert.deepEqual(await storage.get("private-bucket", "opaque/server-key"), Uint8Array.from([1, 2, 3]));
  assert.deepEqual(await storage.get("retired-bucket", "opaque/historical-key"), Uint8Array.from([1, 2, 3]));
  await assert.rejects(storage.get("unapproved-bucket", "key"), { message: "Storage operation failed" });
  assert.ok(commands.every((command) => command instanceof GetObjectCommand));
});

test("discards a streamed download rejected by its declared or actual size", async () => {
  let destroyed = 0;
  const fake = {
    async send() {
      return {
        ContentLength: 10 * 1024 * 1024 + 1,
        Body: Object.assign((async function* () { yield Uint8Array.of(1); })(), { destroy() { destroyed += 1; } }),
      };
    },
  } as unknown as S3Client;
  const storage = createS3Storage(fake, { currentBucket: "private-bucket" });

  await assert.rejects(storage.get("private-bucket", "key"), { message: "Storage operation failed" });
  assert.equal(destroyed, 1);
});

test("fails closed without the current bucket configuration", async () => {
  const storage = createS3Storage({ async send() { return {}; } } as unknown as S3Client, {});
  await assert.rejects(storage.get("any-bucket", "key"), { message: "Storage operation failed" });
});

test("rejects a finished body that differs from its declared length", async () => {
  const fake = {
    async send() {
      return { ContentLength: 3, Body: (async function* () { yield Uint8Array.of(1, 2); })() };
    },
  } as unknown as S3Client;
  const storage = createS3Storage(fake, { currentBucket: "private-bucket" });
  await assert.rejects(storage.get("private-bucket", "key"), { message: "Storage operation failed" });
});

test("accepts HTTPS or loopback endpoints only", () => {
  assert.equal(isValidS3Endpoint("https://s3.example.test"), true);
  assert.equal(isValidS3Endpoint("http://localhost:9000"), true);
  assert.equal(isValidS3Endpoint("http://127.0.0.1:9000"), true);
  assert.equal(isValidS3Endpoint("http://s3.example.test"), false);
  assert.equal(isValidS3Endpoint("https://user:pass@s3.example.test"), false);
  assert.equal(isValidS3Endpoint("https://s3.example.test/path"), false);
  assert.equal(isValidS3Endpoint("https://s3.example.test/?bucket=x"), false);
});

test("destroys a download stream when its request times out", async () => {
  let destroyed = 0;
  const fake = {
    async send(_command: unknown, options: { abortSignal: AbortSignal }) {
      const body = {
        [Symbol.asyncIterator]() { return this; },
        next() {
          return new Promise<never>((_resolve, reject) => {
            options.abortSignal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
          });
        },
        destroy() { destroyed += 1; },
      };
      return { Body: body };
    },
  } as unknown as S3Client;
  const storage = createS3Storage(fake, { currentBucket: "private-bucket", requestTimeoutMs: 2 });

  await assert.rejects(storage.get("private-bucket", "key"), { message: "Storage operation failed" });
  assert.equal(destroyed, 1);
});
