import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export function isValidS3Endpoint(value) {
  try {
    const endpoint = new URL(value);
    const host = endpoint.hostname.replace(/^\[|\]$/g, "");
    const loopback = host === "localhost" || host.endsWith(".localhost") || host === "::1" ||
      /^127(?:\.\d{1,3}){3}$/.test(host);
    return !endpoint.username && !endpoint.password && endpoint.pathname === "/" &&
      !endpoint.search && !endpoint.hash && (endpoint.protocol === "https:" || (loopback && endpoint.protocol === "http:"));
  } catch {
    return false;
  }
}

export const env = createEnv({
  /*
   * Serverside Environment variables, not available on the client.
   * Will throw if you access these variables on the client.
   */
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]),
    DATABASE_URL: z.url().min(1),
    JWT_SECRET: z.string().min(1),
    COOKIE_SECURE: z.stringbool().default(false),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_FROM: z.string().optional(),
    SMTP_TLS_CA: z.string().optional(),
    APP_URL: z.url().optional(),
    TRUSTED_PROXY_IP_HEADER: z.string().regex(/^[a-z0-9-]+$/i).optional(),
    CRON_SECRET: z.string().min(32).optional(),
    S3_BUCKET: z.string().trim().min(1).optional(),
    // Keep retired buckets accessible while their metadata or durable cleanup tombstones remain.
    S3_ALLOWED_BUCKETS: z.string().optional(),
    S3_REGION: z.string().trim().min(1).optional(),
    S3_ENDPOINT: z.url().refine(isValidS3Endpoint,
      "S3_ENDPOINT must be HTTPS, or HTTP on loopback, without credentials, path, query, or fragment").optional(),
    S3_ACCESS_KEY_ID: z.string().min(1).optional(),
    S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  },
  /*
   * Environment variables available on the client (and server).
   *
   * 💡 You'll get type errors if these are not prefixed with NEXT_PUBLIC_.
   */
  client: {
    NEXT_PUBLIC_API_URL: z.url().min(1),
  },
  /*
   * Due to how Next.js bundles environment variables on Edge and Client,
   * we need to manually destructure them to make sure all are included in bundle.
   *
   * 💡 You'll get type errors if not all variables from `server` & `client` are included here.
   */
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    COOKIE_SECURE: process.env.COOKIE_SECURE || undefined,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
    SMTP_TLS_CA: process.env.SMTP_TLS_CA,
    APP_URL: process.env.APP_URL,
    TRUSTED_PROXY_IP_HEADER: process.env.TRUSTED_PROXY_IP_HEADER,
    CRON_SECRET: process.env.CRON_SECRET,
    S3_BUCKET: process.env.S3_BUCKET,
    S3_ALLOWED_BUCKETS: process.env.S3_ALLOWED_BUCKETS,
    S3_REGION: process.env.S3_REGION,
    S3_ENDPOINT: process.env.S3_ENDPOINT,
    S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,

    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
});
