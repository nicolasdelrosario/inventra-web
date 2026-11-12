import { Routes } from "@/core/routes";
import { env } from "@/env.mjs";
import { recoveryBaseUrl } from "@/models/auth/recovery-url";
import { createSmtpTransport } from "@/models/auth/smtp";

export async function sendMembershipInvitation(
  to: string,
  token: string,
  companyName: string
) {
  const link = new URL(
    Routes.acceptInvitation.path,
    recoveryBaseUrl(env.APP_URL ?? "", env.NODE_ENV)
  );
  link.searchParams.set("token", token);

  const transport = createSmtpTransport();
  try {
    await transport.sendMail({
      from: env.SMTP_FROM,
      to,
      subject: `Invitación para unirte a ${companyName}`,
      text: `Te invitaron a unirte a ${companyName} en Inventra. Acepta la invitación en este enlace (válido por 7 días): ${link.href}\n\nSi no esperabas esta invitación, ignora este mensaje.`,
    });
  } finally {
    transport.close();
  }
}
