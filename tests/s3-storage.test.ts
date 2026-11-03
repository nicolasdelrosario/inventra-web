import assert from "node:assert/strict";
import test from "node:test";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";

// Supply inert values before importing env.mjs; tests never load .env or construct a real client.
Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_URL: "postgres://test.invalid/test",
  JWT_SECRET: "test-only-not-a-secret",
  NEXT_PUBLIC_API_URL: "http://localhost",
});
for (const name of ["S3_BUCKET", "S3_ALLOWED_BUCKETS", "S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]) {
  delete process.env[name];
}

const { isValidS3Endpoint } = await import("../src/env.mjs");
const { createS3Storage } = await import("../src/server/storage/s3");

test("stores, retrieves and deletes private S3 objects", async () => {
  const commands: unknown[] = [];
  const fake = {
    async send(command: unknown) {
      commands.push(command);
      if (command instanceof GetObjectCommand) {
        return { ContentLength: 3, Body: (async function* () { yield new Uint8Array([1, 2]); yield new Uint8Array([3]); })() };
      }
      return {};
    },
  } as unknown as S3Client;
  const storage = createS3Storage(fake, { currentBucket: "private-bucket", allowedBuckets: ["retired-bucket"] });
  const bytes = Uint8Array.from([1, 2, 3]);

  await storage.upload("private-bucket", "opaque/server-key", bytes, "image/png");
  assert.deepEqual(await storage.get("private-bucket", "opaque/server-key"), bytes);
  await storage.delete("private-bucket", "opaque/server-key");

  assert.ok(commands[0] instanceof PutObjectCommand);
  assert.equal((commands[0] as PutObjectCommand).input.ACL, undefined);
  assert.deepEqual((commands[0] as PutObjectCommand).input, {
    Bucket: "private-bucket", Key: "opaque/server-key", Body: bytes, ContentType: "image/png",
  });
  assert.ok(commands[1] instanceof GetObjectCommand);
  assert.ok(commands[2] instanceof DeleteObjectCommand);
});

test("rejects oversized uploads and streamed downloads", async () => {
  let destroyed = 0;
  const fake = {
    async send() {
      return {
        Body: Object.assign((async function* () {
          yield new Uint8Array(10 * 1024 * 1024);
          yield new Uint8Array([1]);
        })(), { destroy() { destroyed += 1; } }),
      };
    },
  } as unknown as S3Client;
  const storage = createS3Storage(fake, { currentBucket: "private-bucket" });
  await assert.rejects(storage.upload("private-bucket", "key", new Uint8Array(10 * 1024 * 1024 + 1), "application/pdf"));
  await assert.rejects(storage.get("private-bucket", "key"), { message: "Storage operation failed" });
  assert.equal(destroyed, 1);
});

test("discards a body rejected by its declared size", async () => {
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

test("allows historical buckets only for reads and deletes", async () => {
  const commands: unknown[] = [];
  const fake = {
    async send(command: unknown) {
      commands.push(command);
      return command instanceof GetObjectCommand
        ? { ContentLength: 1, Body: (async function* () { yield new Uint8Array([7]); })() }
        : {};
    },
  } as unknown as S3Client;
  const storage = createS3Storage(fake, {
    currentBucket: "current-bucket", allowedBuckets: ["retired-bucket"],
  });

  await storage.upload("current-bucket", "key", Uint8Array.of(1), "application/pdf");
  await assert.rejects(storage.upload("retired-bucket", "key", Uint8Array.of(1), "application/pdf"),
    { message: "Storage operation failed" });
  assert.deepEqual(await storage.get("retired-bucket", "key"), Uint8Array.of(7));
  await storage.delete("retired-bucket", "key");
  await assert.rejects(storage.get("unapproved-bucket", "key"), { message: "Storage operation failed" });
  await assert.rejects(storage.delete("unapproved-bucket", "key"), { message: "Storage operation failed" });
  assert.equal(commands.length, 3);
});

test("fails closed without the current bucket configuration", async () => {
  const storage = createS3Storage({ async send() { return {}; } } as unknown as S3Client, {});
  await assert.rejects(storage.upload("any-bucket", "key", Uint8Array.of(1), "application/pdf"),
    { message: "Storage operation failed" });
  await assert.rejects(storage.get("any-bucket", "key"), { message: "Storage operation failed" });
  await assert.rejects(storage.delete("any-bucket", "key"), { message: "Storage operation failed" });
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
