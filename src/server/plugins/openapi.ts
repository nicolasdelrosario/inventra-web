import Elysia from "elysia";
import openapi, { fromTypes } from "@elysiajs/openapi";
import z from "zod";

export const openapiPlugin = new Elysia().use(
  openapi({
    documentation: {
      info: {
        title: "Inventra API",
        version: "1.0.0",
      },
    },

    references: fromTypes(),

    mapJsonSchema: {
      zod: z.toJSONSchema,
    },

    swagger: {
      theme: "dark",
      autoDarkMode: true,
    },
  })
);
