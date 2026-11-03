import assert from "node:assert/strict";
import { createServer, type IncomingMessage } from "node:http";
import test from "node:test";

const accessKeyId = "local-s3-test-access";
const secretAccessKey = "local-s3-test-secret-never-transmitted";
const bucket = "private-test-bucket";
const retiredBucket = "retired-test-bucket";

function collect(request: IncomingMessage) {
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

test("S3 adapter round-trips through a loopback S3-compatible HTTP server", {
  skip: process.env.RUN_S3_STORAGE_INTEGRATION !== "1"
    ? "Set RUN_S3_STORAGE_INTEGRATION=1 to run the local S3 wire integration test"
    : false,
}, async () => {
  const objects = new Map<string, { body: Buffer; contentType: string }>();
  const requests: Array<{ method: string; path: string; headers: IncomingMessage["headers"] }> = [];
  const server = createServer(async (request, response) => {
    const body = await collect(request);
    requests.push({ method: request.method!, path: request.url!, headers: request.headers });
    const [requestBucket, ...keyParts] = decodeURIComponent(new URL(request.url!, "http://127.0.0.1").pathname.slice(1)).split("/");
    const key = keyParts.join("/");
    const objectKey = `${requestBucket}/${key}`;

    if (request.headers.authorization?.includes(`Credential=${accessKeyId}/`)) {
      // Credentials are only used by the client to create an Authorization signature.
    } else {
      response.writeHead(403).end("<Error><Code>AccessDenied</Code></Error>");
      return;
    }

    if (request.method === "PUT") {
      objects.set(objectKey, { body, contentType: request.headers["content-type"] ?? "" });
      response.writeHead(200, { etag: '"local-etag"' }).end();
    } else if (request.method === "GET") {
      const object = objects.get(objectKey);
      if (!object) {
        response.writeHead(404).end("<Error><Code>NoSuchKey</Code></Error>");
        return;
      }
      response.writeHead(200, {
        "content-length": object.body.length,
        "content-type": object.contentType,
      }).end(object.body);
    } else if (request.method === "DELETE") {
      objects.delete(objectKey);
      response.writeHead(204).end();
    } else {
      response.writeHead(405).end();
    }
  });

  const originalEnv = new Map<string, string | undefined>();
  const testEnv: Record<string, string> = {
    NODE_ENV: "test",
    DATABASE_URL: "postgres://test:test@127.0.0.1:1/test_only_unused",
    JWT_SECRET: "local-s3-test-jwt-secret",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
    S3_REGION: "us-east-1",
    S3_BUCKET: bucket,
    S3_ALLOWED_BUCKETS: retiredBucket,
    S3_ACCESS_KEY_ID: accessKeyId,
    S3_SECRET_ACCESS_KEY: secretAccessKey,
  };
  for (const [name, value] of Object.entries(testEnv)) {
    originalEnv.set(name, process.env[name]);
    process.env[name] = value;
  }

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as { port: number }).port;
  const endpoint = `http://127.0.0.1:${port}`;
  assert.equal(new URL(endpoint).hostname, "127.0.0.1", "S3 integration endpoint must stay loopback");
  originalEnv.set("S3_ENDPOINT", process.env.S3_ENDPOINT);
  Object.assign(process.env, { ...testEnv, S3_ENDPOINT: endpoint });

  let client: import("@aws-sdk/client-s3").S3Client | undefined;
  try {
    const [{ S3Client }, { createS3Storage }] = await Promise.all([
      import("@aws-sdk/client-s3"),
      import("../src/server/storage/s3"),
    ]);
    client = new S3Client({
      region: "us-east-1",
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
      maxAttempts: 1,
    });
    const storage = createS3Storage(client, { currentBucket: bucket, allowedBuckets: [retiredBucket] });
    const key = "integration/nested object.bin";
    const content = Buffer.from("loopback-only S3 wire roundtrip\0payload");

    await storage.upload(bucket, key, content, "application/octet-stream");
    assert.deepEqual(objects.get(`${bucket}/${key}`)?.body, content, JSON.stringify(requests.map(({ method, path }) => [method, path])));
    assert.equal(objects.get(`${bucket}/${key}`)?.contentType, "application/octet-stream");
    assert.deepEqual(await storage.get(bucket, key), Uint8Array.from(content));
    await storage.delete(bucket, key);
    assert.equal(objects.has(`${bucket}/${key}`), false);

    await assert.rejects(storage.get("unapproved-test-bucket", key), { message: "Storage operation failed" });
    await assert.rejects(storage.delete("unapproved-test-bucket", key), { message: "Storage operation failed" });
    await assert.rejects(storage.upload(retiredBucket, key, content, "application/octet-stream"), {
      message: "Storage operation failed",
    });
    await assert.rejects(
      createS3Storage(client, { allowedBuckets: [retiredBucket] }).get(retiredBucket, key),
      { message: "Storage operation failed" },
    );
    assert.equal(requests.length, 3, "rejected bucket operations must not reach the server");
    assert.ok(requests.every(({ path }) => path.startsWith(`/${bucket}/`)));
    assert.ok(requests.every(({ headers }) => headers["x-amz-acl"] === undefined), "requests must not set a public ACL");
    assert.ok(requests.every(({ headers }) => headers.authorization?.includes(`Credential=${accessKeyId}/`)));
    assert.ok(requests.every(({ headers }) =>
      !JSON.stringify(headers).includes(secretAccessKey)
    ), "the secret key must never appear on the wire");
  } finally {
    client?.destroy();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    for (const [name, value] of originalEnv) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});
