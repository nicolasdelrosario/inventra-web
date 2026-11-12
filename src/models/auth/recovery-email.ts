import { env } from "@/env.mjs";
import { recoveryBaseUrl } from "@/models/auth/recovery-url";
import { createSmtpTransport } from "@/models/auth/smtp";

export async function sendRecoveryEmail(to: string, token: string) {
  if (!env.APP_URL) throw new Error("Email transport is not configured");
  const transport = createSmtpTransport();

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
