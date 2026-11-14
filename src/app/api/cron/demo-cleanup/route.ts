import { timingSafeEqual } from "node:crypto";

import { env } from "@/env.mjs";
import { DemoService } from "@/models/demo/mvc/service";

const unauthorized = () =>
  Response.json(
    { message: "No autorizado" },
    { status: 401, headers: { "cache-control": "no-store" } }
  );

export async function POST(request: Request) {
  const secret = env.CRON_SECRET;
  if (!secret)
    return Response.json(
      { message: "Limpieza no configurada" },
      { status: 503, headers: { "cache-control": "no-store" } }
    );

  const authorization = request.headers.get("authorization") ?? "";
  const supplied = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  const expectedBytes = Buffer.from(secret);
  const suppliedBytes = Buffer.from(supplied);
  if (
    suppliedBytes.length !== expectedBytes.length ||
    !timingSafeEqual(suppliedBytes, expectedBytes)
  )
    return unauthorized();

  const result = await DemoService.cleanupExpired();
  return Response.json(result, {
    headers: { "cache-control": "no-store" },
  });
}
