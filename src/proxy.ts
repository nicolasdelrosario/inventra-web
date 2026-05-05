import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { Routes } from "@/core/routes";
import { decodeJwtPayload } from "@/lib/jwt";

const PUBLIC_ROUTES = [
  Routes.home.path,
  Routes.login.path,
  Routes.demo.path,
  Routes.register.path,
  Routes.forgotPassword.path,
  Routes.resetPassword.path,
];

const WORKSPACE_ROUTES = [
  Routes.selectWorkspace.path,
  Routes.createCompany.path,
];

export function proxy(request: NextRequest) {
  const token = request.cookies.get("session")?.value;
  const { pathname } = request.nextUrl;

  const isPublic = PUBLIC_ROUTES.some((path) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path)
  );
  const isWorkspaceRoute = WORKSPACE_ROUTES.some((path) =>
    pathname.startsWith(path)
  );

  if (!token) {
    if (isPublic || isWorkspaceRoute) return NextResponse.next();
    return NextResponse.redirect(new URL(Routes.login.path, request.url));
  }

  const payload = decodeJwtPayload(token);
  const hasCompany = typeof payload?.companyId === "string";

  if (isPublic) {
    return NextResponse.redirect(new URL(Routes.dashboard.path, request.url));
  }

  if (isWorkspaceRoute && hasCompany) {
    return NextResponse.redirect(new URL(Routes.dashboard.path, request.url));
  }

  if (!isWorkspaceRoute && !hasCompany) {
    return NextResponse.redirect(
      new URL(Routes.selectWorkspace.path, request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff|woff2|ttf|otf|css|js)).*)",
  ],
};
