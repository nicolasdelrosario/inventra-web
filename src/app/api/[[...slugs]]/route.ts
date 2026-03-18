import { node } from "@elysiajs/node";
import { Elysia } from "elysia";

import { openapiPlugin } from "@/server/plugins/openapi";
import { authPlugin } from "@/server/plugins/auth";

import { authController } from "@/models/auth/mvc/controller";
import { companiesController } from "@/models/companies/mvc/controller";

const app = new Elysia({
  adapter: node(),
  normalize: true,
  prefix: "/api/v1",
})
  .use(openapiPlugin)
  .use(authPlugin)
  .use(authController)
  .use(companiesController);

export type App = typeof app;

export const GET = app.fetch;
export const POST = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;
