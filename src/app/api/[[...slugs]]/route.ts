import { node } from "@elysiajs/node";
import { Elysia } from "elysia";

import { openapiPlugin } from "@/server/plugins/openapi";
import { jwtPlugin } from "@/server/plugins/jwt";

import { authController } from "@/models/auth/mvc/controller";

const app = new Elysia({
  adapter: node(),
  normalize: true,
  prefix: "/api/v1",
})
  .use(openapiPlugin)
  .use(jwtPlugin)
  .use(authController);

export type App = typeof app;

export const GET = app.fetch;
export const POST = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;
