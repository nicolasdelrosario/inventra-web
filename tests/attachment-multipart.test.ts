import assert from "node:assert/strict";
import test from "node:test";

Object.assign(process.env, {
  NODE_ENV: "test", DATABASE_URL: "postgres://test.invalid/test", JWT_SECRET: "test-only-not-a-secret",
  NEXT_PUBLIC_API_URL: "http://localhost",
});
for (const name of ["S3_BUCKET", "S3_ALLOWED_BUCKETS", "S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]) delete process.env[name];

const { readMultipartBody } = await import("../src/models/attachments/mvc/controller");

function request(chunks: Uint8Array[], headers: Record<string, string> = {}) {
  let index = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index === chunks.length) controller.close();
      else controller.enqueue(chunks[index++]!);
    },
  });
  return new Request("http://localhost/api/v1/attachments", {
    method: "POST", headers: { "content-type": "multipart/form-data; boundary=abc", ...headers }, body,
    // Node's Request requires duplex for streaming uploads.
    duplex: "half",
  } as RequestInit);
}

test("caps streamed multipart bytes even when Content-Length is absent or lies", async () => {
  const max = 16;
  const bounded = await readMultipartBody(request([new Uint8Array(8), new Uint8Array(8)]), max);
  assert.equal((await bounded.arrayBuffer()).byteLength, max);
  await assert.rejects(readMultipartBody(request([new Uint8Array(8), new Uint8Array(9)]), max), /byte limit|too large/i);
  await assert.rejects(readMultipartBody(request([new Uint8Array(17)], { "content-length": "1" }), max), /byte limit|too large/i);
  await assert.rejects(readMultipartBody(request([new Uint8Array(1)], { "content-length": "17" }), max), /too large/i);
});
