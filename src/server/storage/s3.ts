import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type S3Client as S3ClientType,
} from "@aws-sdk/client-s3";

import { env } from "../../env.mjs";

const maxObjectBytes = 10 * 1024 * 1024;
const requestTimeoutMs = 15_000;
const genericStorageError = "Storage operation failed";

type StorageConfig = { currentBucket?: string; allowedBuckets?: string[]; requestTimeoutMs?: number };

function isBucketName(bucket: string) {
  return bucket.length >= 3 && bucket.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])$/.test(bucket) && !/\.\.|\.-|-\./.test(bucket);
}

function configuredStorage(): StorageConfig {
  const currentBucket = env.S3_BUCKET;
  const rawAllowed = env.S3_ALLOWED_BUCKETS;
  const allowedBuckets = rawAllowed === undefined ? [] : rawAllowed.split(",");
  if (
    (currentBucket !== undefined && !isBucketName(currentBucket)) ||
    allowedBuckets.some((bucket) => bucket !== bucket.trim() || !isBucketName(bucket))
  ) throw new Error(genericStorageError);
  return { currentBucket, allowedBuckets };
}

function configuredClient() {
  if (!env.S3_REGION) throw new Error("S3_REGION is not configured");
  if (Boolean(env.S3_ACCESS_KEY_ID) !== Boolean(env.S3_SECRET_ACCESS_KEY)) {
    throw new Error("Both S3 credentials must be configured together");
  }

  return new S3Client({
    region: env.S3_REGION,
    ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT, forcePathStyle: true } : {}),
    ...(env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
      ? { credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY } }
      : {}),
    maxAttempts: 1,
  });
}

async function send<T>(client: S3ClientType, command: unknown, timeoutMs = requestTimeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await client.send(command as never, { abortSignal: controller.signal }) as T;
  } finally {
    clearTimeout(timeout);
  }
}

function validateLocation(bucket: string, key: string, storage: StorageConfig, upload = false) {
  if (!isBucketName(bucket) || !key.trim()) throw new Error(genericStorageError);
  const permittedBuckets = new Set([storage.currentBucket, ...(storage.allowedBuckets ?? [])]);
  if (!storage.currentBucket || (upload ? bucket !== storage.currentBucket : !permittedBuckets.has(bucket))) {
    throw new Error(genericStorageError);
  }
}

async function discardBody(body: unknown) {
  const stream = body as { destroy?: () => void; cancel?: () => Promise<void> } | undefined;
  try {
    if (stream?.destroy) stream.destroy();
    else await stream?.cancel?.();
  } catch {
    // Cleanup is best-effort; the operation still returns its generic failure.
  }
}

export function createS3Storage(client?: S3ClientType, storageConfig = configuredStorage()) {
  let activeClient = client;
  const getClient = () => (activeClient ??= configuredClient());
  return {
    async upload(bucket: string, key: string, body: Uint8Array, contentType: string) {
      validateLocation(bucket, key, storageConfig, true);
      if (!body.byteLength || body.byteLength > maxObjectBytes) throw new Error(genericStorageError);
      try {
        await send(getClient(), new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }),
          storageConfig.requestTimeoutMs);
      } catch {
        throw new Error(genericStorageError);
      }
    },

    async get(bucket: string, key: string) {
      validateLocation(bucket, key, storageConfig);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), storageConfig.requestTimeoutMs ?? requestTimeoutMs);
      let responseBody: unknown;
      try {
        const result = await getClient().send(new GetObjectCommand({ Bucket: bucket, Key: key }), {
          abortSignal: controller.signal,
        });
        responseBody = result.Body;
        if (!result.Body) throw new Error(genericStorageError);
        if (result.ContentLength !== undefined && result.ContentLength > maxObjectBytes) {
          throw new Error(genericStorageError);
        }

        const chunks: Uint8Array[] = [];
        let size = 0;
        for await (const chunk of result.Body as AsyncIterable<Uint8Array>) {
          size += chunk.byteLength;
          if (size > maxObjectBytes) throw new Error(genericStorageError);
          chunks.push(chunk);
        }
        const body = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
          body.set(chunk, offset);
          offset += chunk.byteLength;
        }
        return body;
      } catch {
        await discardBody(responseBody);
        throw new Error(genericStorageError);
      } finally {
        clearTimeout(timeout);
      }
    },

    async delete(bucket: string, key: string) {
      validateLocation(bucket, key, storageConfig);
      try {
        await send(getClient(), new DeleteObjectCommand({ Bucket: bucket, Key: key }), storageConfig.requestTimeoutMs);
      } catch {
        throw new Error(genericStorageError);
      }
    },
  };
}

export const s3Storage = createS3Storage();
