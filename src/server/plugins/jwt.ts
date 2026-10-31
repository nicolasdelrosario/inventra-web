import { jwt } from "@elysiajs/jwt";
import { Elysia, t } from "elysia";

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
      sessionVersion: t.Integer({ minimum: 0 }),
      companyId: t.Optional(t.String()),
      role: t.Optional(t.Enum(UserRole)),
    }),
  })
);
