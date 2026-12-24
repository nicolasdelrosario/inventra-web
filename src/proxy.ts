import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { Routes } from "@/core/routes";
import { env } from "@/env.mjs";
import { decodeJwtPayload } from "@/lib/jwt";

const secureCookies = env.NODE_ENV === "production";

const PUBLIC_ROUTES = [
  Routes.home.path,
  Routes.login.path,
  Routes.demo.path,
  Routes.register.path,
  Routes.forgotPassword.path,
  Routes.resetPassword.path,
  Routes.acceptInvitation.path,
  Routes.privacy.path,
  Routes.terms.path,
];

const WORKSPACE_ROUTES = [
  Routes.selectWorkspace.path,
  Routes.createCompany.path,
];

export function proxy(request: NextRequest) {
  const token = request.cookies.get("session")?.value;
  const { pathname } = request.nextUrl;
  const isRecoveryPage =
    pathname === Routes.forgotPassword.path ||
    pathname === Routes.resetPassword.path ||
    pathname === `${Routes.resetPassword.path}/submit`;
  const isInvitationPage = pathname === Routes.acceptInvitation.path;
  const next = () => {
    const response = NextResponse.next();
    if (isInvitationPage) {
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("Cache-Control", "no-store");
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    if (pathname === Routes.resetPassword.path) {
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("Cache-Control", "no-store");
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    return response;
  };

  if (
    pathname === Routes.resetPassword.path &&
    request.nextUrl.searchParams.has("token")
  ) {
    const values = request.nextUrl.searchParams.getAll("token");
    if (values.length === 1 && values[0]) {
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.search = "?recovery=1";
      const response = NextResponse.redirect(cleanUrl);
      response.cookies.set("recovery_reset_token", values[0], {
        httpOnly: true,
        secure: secureCookies || request.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: Routes.resetPassword.path,
        maxAge: 60 * 60,
      });
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("Cache-Control", "no-store");
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
      return response;
    }
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.search = "";
    const response = NextResponse.redirect(cleanUrl);
    if (request.cookies.has("recovery_reset_token")) {
      response.cookies.set("recovery_reset_token", "", {
        httpOnly: true,
        secure: secureCookies || request.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: Routes.resetPassword.path,
        maxAge: 0,
      });
    }
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  if (pathname === Routes.resetPassword.path) {
    const markers = request.nextUrl.searchParams.getAll("recovery");
    if (markers.length === 1 && markers[0] === "1") return next();
    if (request.nextUrl.search || request.cookies.has("recovery_reset_token")) {
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.search = "";
      const response = NextResponse.redirect(cleanUrl);
      response.cookies.set("recovery_reset_token", "", {
        httpOnly: true,
        secure: secureCookies || request.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: Routes.resetPassword.path,
        maxAge: 0,
      });
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("Cache-Control", "no-store");
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
      return response;
    }
  }

  const isPublic = PUBLIC_ROUTES.some((path) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path)
  );
  const isWorkspaceRoute = WORKSPACE_ROUTES.some((path) =>
    pathname.startsWith(path)
  );

  if (!token) {
    if (isPublic || isWorkspaceRoute) return next();
    return NextResponse.redirect(new URL(Routes.login.path, request.url));
  }

  const payload = decodeJwtPayload(token);
  const hasCompany = typeof payload?.companyId === "string";

  if (isRecoveryPage || isInvitationPage) return next();

  if (
    pathname === Routes.privacy.path ||
    pathname === Routes.terms.path
  )
    return next();

  if (isPublic) {
    if (pathname === Routes.login.path || pathname === Routes.demo.path)
      return next();
    return NextResponse.redirect(new URL(Routes.dashboard.path, request.url));
  }

  if (pathname.startsWith(Routes.createCompany.path) && hasCompany) {
    return NextResponse.redirect(new URL(Routes.dashboard.path, request.url));
  }

  if (!isWorkspaceRoute && !hasCompany) {
    return NextResponse.redirect(
      new URL(Routes.selectWorkspace.path, request.url)
    );
  }

  return next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots\\.txt$|sitemap\\.xml$|manifest\\.webmanifest$|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff|woff2|ttf|otf|css|js)).*)",
  ],
};
