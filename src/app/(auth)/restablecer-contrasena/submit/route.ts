import { type NextRequest, NextResponse } from "next/server";

import { ServiceError } from "@/core/errors";
import { env } from "@/env.mjs";
import { verifyToken } from "@/lib/jwt";
import { AuthService, RecoveryRateLimitError } from "@/models/auth/mvc/service";
import { recoveryBaseUrl } from "@/models/auth/recovery-url";
import { passwordUpdatedCode, resetPasswordSchema } from "@/models/auth/schemas";
import { trustedClientIp } from "@/models/auth/trusted-client-ip";
import { resolveSession } from "@/server/auth/session";

const TOKEN_COOKIE = "recovery_reset_token";
const INVALID_LINK = "El enlace no es válido o ha caducado.";
const privateHeaders = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

function clearTokenCookie(response: NextResponse, secure: boolean) {
  response.cookies.set(TOKEN_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/restablecer-contrasena",
    maxAge: 0,
  });
}

export async function POST(request: NextRequest) {
  const secure =
    env.NODE_ENV === "production" || request.nextUrl.protocol === "https:";
  const origin = request.headers.get("origin");
  let allowedOrigin: string;
  try {
    allowedOrigin = recoveryBaseUrl(env.APP_URL ?? "", env.NODE_ENV).origin;
  } catch {
    allowedOrigin = "";
  }
  if (
    !origin ||
    origin !== allowedOrigin ||
    (request.headers.get("sec-fetch-site") &&
      request.headers.get("sec-fetch-site") !== "same-origin")
  ) {
    return NextResponse.json(
      { message: INVALID_LINK },
      { status: 403, headers: privateHeaders }
    );
  }

  const sessionToken = request.cookies.get("session")?.value;
  const sessionPayload = sessionToken ? await verifyToken(sessionToken) : null;
  if ((await resolveSession(sessionPayload))?.isDemo) {
    return NextResponse.json(
      { message: INVALID_LINK },
      { status: 400, headers: privateHeaders }
    );
  }

  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { message: INVALID_LINK },
      { status: 400, headers: privateHeaders }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Ingresa una contraseña válida." },
      { status: 422, headers: privateHeaders }
    );
  }
  const parsed = resetPasswordSchema.safeParse({
    token,
    password:
      typeof body === "object" && body !== null && "password" in body
        ? body.password
        : undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Ingresa una contraseña válida." },
      { status: 422, headers: privateHeaders }
    );
  }

  try {
    await AuthService.resetPassword(parsed.data, trustedClientIp(request));
    const response = NextResponse.json(
      { code: passwordUpdatedCode, message: "Contraseña actualizada." },
      { headers: privateHeaders }
    );
    clearTokenCookie(response, secure);
    return response;
  } catch (error) {
    const status = error instanceof ServiceError ? 400 : 500;
    const response = NextResponse.json(
      { message: INVALID_LINK },
      { status, headers: privateHeaders }
    );
    if (
      error instanceof ServiceError &&
      !(error instanceof RecoveryRateLimitError)
    ) {
      clearTokenCookie(response, secure);
    }
    return response;
  }
}
