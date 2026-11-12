import { Elysia } from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { AccountService } from "@/models/account/mvc/service";
import { updateProfileSchema } from "@/models/account/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const accountController = new Elysia({
  prefix: "/account",
  detail: { tags: ["Cuenta"], description: "Datos personales de la cuenta." },
})
  .onError(errorHandler)
  .use(authPlugin)
  .get(
    "/me",
    async ({ session, status }) => {
      if (!session) return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
      return AccountService.getProfile(session.userId);
    },
    { requireAuth: true, detail: { summary: "Ver mi cuenta" } }
  )
  .patch(
    "/me",
    async ({ session, body, status }) => {
      if (!session)
        return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
      return AccountService.updateProfile(session, body);
    },
    {
      body: updateProfileSchema,
      requireAuth: true,
      detail: { summary: "Actualizar mis nombres y apellidos" },
    }
  );
