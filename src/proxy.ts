import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { Routes } from "@/core/routes";

const PUBLIC_ROUTES = [
  Routes.home.path,
  Routes.login.path,
  Routes.register.path,
  Routes.forgotPassword.path,
  Routes.resetPassword.path,
];

export function proxy(request: NextRequest) {
  const token = request.cookies.get("session")?.value;

  const pathname = request.nextUrl.pathname;

  const isPublic = PUBLIC_ROUTES.some((path) => {
    if (path === "/") return pathname === "/";
    return pathname.startsWith(path);
  });

  if (!token && !isPublic) {
    return NextResponse.redirect(new URL(Routes.login.path, request.url));
  }

  if (token && isPublic) {
    return NextResponse.redirect(new URL(Routes.dashboard.path, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
