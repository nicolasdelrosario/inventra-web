import { isIP } from "node:net";

import { env } from "@/env.mjs";

export function trustedClientIp(request: { headers: Pick<Headers, "get"> }) {
  const header = env.TRUSTED_PROXY_IP_HEADER;
  if (!header) return null;
  const value = request.headers.get(header)?.trim();
  if (!value) return null;
  const version = isIP(value);
  if (version === 4) return value;
  if (version !== 6) return null;

  const canonical = new URL(`http://[${value}]/`).hostname.slice(1, -1);
  const mapped = canonical.match(/^::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/);
  if (!mapped) return canonical;

  const high = Number.parseInt(mapped[1]!, 16);
  const low = Number.parseInt(mapped[2]!, 16);
  return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
}
