import { env } from "@/env.mjs";

export function sessionCookieOptions(request: Request, maxAge: number) {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure:
      env.NODE_ENV === "production" ||
      env.COOKIE_SECURE ||
      request.url.startsWith("https:"),
    maxAge,
  };
}
