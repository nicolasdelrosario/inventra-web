import { createTransport } from "nodemailer";

import { env } from "@/env.mjs";

export function createSmtpTransport() {
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_FROM || !env.APP_URL)
    throw new Error("Email transport is not configured");
  if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS))
    throw new Error("Email transport credentials are incomplete");

  return createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    requireTLS: env.SMTP_PORT !== 465,
    auth: env.SMTP_USER
      ? { user: env.SMTP_USER, pass: env.SMTP_PASS! }
      : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
    tls: {
      rejectUnauthorized: true,
      minVersion: "TLSv1.2",
      ca: env.SMTP_TLS_CA,
    },
    logger: false,
    debug: false,
  });
}
