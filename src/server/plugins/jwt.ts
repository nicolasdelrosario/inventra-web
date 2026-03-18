import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";

import { UserRole } from "@/core/constants";

import { env } from "@/env.mjs";

export const jwtPlugin = new Elysia({ name: "jwt" }).use(
  jwt({
    name: "jwt",
    secret: env.JWT_SECRET,
    exp: "8h",
    schema: t.Object({
      userId: t.String(),
      email: t.String(),
      name: t.String(),
      companyId: t.Optional(t.String()),
      role: t.Optional(t.Enum(UserRole)),
    }),
  })
);
