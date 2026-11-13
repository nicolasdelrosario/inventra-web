import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

const runIntegration = process.env.RUN_S3_MINIO_INTEGRATION === "1";
const testAccessKeyId = "inventra-minio-test";
const testSecretAccessKey = "inventra-minio-test-secret-only";

test("S3 read adapter downloads from a private local MinIO bucket", {
  skip: !runIntegration
    ? "Set RUN_S3_MINIO_INTEGRATION=1 and local MinIO connection variables to run this test"
    : false,
}, async () => {
  const endpointValue = process.env.S3_MINIO_ENDPOINT ?? "";
  assert.match(endpointValue, /^http:\/\/127\.0\.0\.1:\d+$/, "MinIO endpoint must be explicit HTTP loopback IPv4 with a port");
  const endpointUrl = new URL(endpointValue);
  assert.equal(endpointUrl.hostname, "127.0.0.1");
  assert.ok(Number(endpointUrl.port) > 0 && Number(endpointUrl.port) <= 65535, "MinIO endpoint must use a valid explicit port");
  assert.equal(process.env.S3_MINIO_ACCESS_KEY_ID, testAccessKeyId, "use only the documented test access key");
  assert.equal(process.env.S3_MINIO_SECRET_ACCESS_KEY, testSecretAccessKey, "use only the documented test secret");

  const bucket = `inventra-minio-test-${randomBytes(8).toString("hex")}`;
  const key = "integration/private-object.bin";
  const content = Buffer.from("MinIO loopback storage integration\0payload");
  const envValues: Record<string, string | undefined> = {
    NODE_ENV: "test",
    DATABASE_URL: "postgres://test:test@127.0.0.1:1/test_only_unused",
    JWT_SECRET: "local-minio-test-jwt-secret",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
    S3_REGION: "us-east-1",
    S3_BUCKET: bucket,
    S3_ENDPOINT: endpointValue,
    S3_ACCESS_KEY_ID: testAccessKeyId,
    S3_SECRET_ACCESS_KEY: testSecretAccessKey,
    S3_ALLOWED_BUCKETS: undefined,
  };
  const originalEnv = new Map<string, string | undefined>();
  for (const [name, value] of Object.entries(envValues)) {
    originalEnv.set(name, process.env[name]);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }

  let client: import("@aws-sdk/client-s3").S3Client | undefined;
  let bucketCreated = false;
  try {
    const [{ S3Client, CreateBucketCommand, ListBucketsCommand, PutObjectCommand }, { createS3Storage }] = await Promise.all([
      import("@aws-sdk/client-s3"),
      import("../src/server/storage/s3"),
    ]);
    client = new S3Client({
      region: "us-east-1",
      endpoint: endpointValue,
      forcePathStyle: true,
      credentials: { accessKeyId: testAccessKeyId, secretAccessKey: testSecretAccessKey },
      maxAttempts: 1,
    });

    await client.send(new ListBucketsCommand({}));
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
    bucketCreated = true;

    const storage = createS3Storage(client, { currentBucket: bucket });
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: content, ContentType: "application/octet-stream" }));
    assert.deepEqual(await storage.get(bucket, key), Uint8Array.from(content));

    const anonymousResponse = await fetch(`${endpointValue}/${bucket}/${key}`);
    try {
      assert.equal(anonymousResponse.status, 403, "anonymous GET of an object in the new private bucket must be denied");
    } finally {
      await anonymousResponse.arrayBuffer();
    }

    console.log(`MinIO integration endpoint: ${endpointValue}; bucket: ${bucket}`);
  } finally {
    try {
      if (bucketCreated && client) {
        const { DeleteBucketCommand, DeleteObjectCommand } = await import("@aws-sdk/client-s3");
        try {
          await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
        } finally {
          await client.send(new DeleteBucketCommand({ Bucket: bucket }));
        }
      }
    } finally {
      client?.destroy();
      for (const [name, value] of originalEnv) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    }
  }
});
