import type { ErrorHandler } from "elysia";

import { ConflictError, RateLimitError, ServiceError } from "@/core/errors";
import { WORKSPACE_CHANGED, WORKSPACE_HEADER } from "@/lib/workspace-session";

export const errorHandler = (ctx: Parameters<ErrorHandler>[0]) => {
  if (ctx.error instanceof RateLimitError) {
    ctx.set.headers["Retry-After"] = String(ctx.error.retryAfterSeconds);
    return ctx.status(429, { message: ctx.error.message });
  }

  if (ctx.error instanceof ConflictError) {
    const { message, code } = ctx.error;
    if (code === WORKSPACE_CHANGED) ctx.set.headers[WORKSPACE_HEADER] = code;
    return ctx.status(409, code ? { message, code } : { message });
  }

  if (ctx.error instanceof ServiceError) {
    return ctx.status(400, {
      message: ctx.error.message,
    });
  }

  if (ctx.code === "INTERNAL_SERVER_ERROR" || ctx.code === "UNKNOWN") {
    console.error("api_request_failed", {
      code: ctx.code,
      method: ctx.request.method,
      route: ctx.route,
    });
    return ctx.status(500, {
      message: "Ha ocurrido un error interno del servidor",
    });
  }

  if (ctx.code === "VALIDATION") {
    return ctx.status(422, {
      message: "Ha ocurrido un error de validación",
      errors: ctx.error.valueError?.errors,
    });
  }
};
