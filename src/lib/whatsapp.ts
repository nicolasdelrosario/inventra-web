import { WHATSAPP_URL } from "@/core/constants";

export function getWhatsAppUrl(message: string): string {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}
