import { JWTPayload, jwtVerify, SignJWT } from "jose";

import { env } from "@/env.mjs";

const getSecret = () => new TextEncoder().encode(env.JWT_SECRET);

export async function signToken(
  payload: Record<string, unknown>
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());

    return payload;
  } catch {
    return null;
  }
}

export function decodeJwtPayload(
  token: string
): Record<string, unknown> | null {
  try {
    const base64Payload = token.split(".")[1];
    if (!base64Payload) return null;
    const json = atob(base64Payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}
