import { createTransport } from "nodemailer";

import { env } from "@/env.mjs";
import { recoveryBaseUrl } from "@/models/auth/recovery-url";

export async function sendRecoveryEmail(to: string, token: string) {
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_FROM || !env.APP_URL)
    throw new Error("Recovery email transport is not configured");
  if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS))
    throw new Error("Recovery email transport credentials are incomplete");

  const transport = createTransport({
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

  try {
    const link = new URL(
      "/restablecer-contrasena",
      recoveryBaseUrl(env.APP_URL, env.NODE_ENV)
    );
    link.searchParams.set("token", token);
    await transport.sendMail({
      from: env.SMTP_FROM,
      to,
      subject: "Recuperación de contraseña",
      text: `Para restablecer tu contraseña, abre este enlace: ${link.href}\n\nSi no solicitaste este cambio, ignora este mensaje.`,
    });
  } finally {
    transport.close();
  }
}
