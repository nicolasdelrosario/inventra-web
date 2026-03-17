import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { verifyToken } from "@/lib/jwt";

import { Routes } from "@/core/routes";

export const verifySession = cache(async () => {
  const token = (await cookies()).get("session")?.value;
  const payload = await verifyToken(token ?? "");

  if (!payload?.id || typeof payload.id !== "string") {
    redirect(Routes.login.path);
  }

  return { isAuth: true, userId: payload.id };
});
