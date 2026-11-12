import { Elysia, t } from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { InvitationsService } from "@/models/invitations/mvc/service";
import { acceptInvitationSchema, createInvitationSchema } from "@/models/invitations/schemas";
import { authPlugin } from "@/server/plugins/auth";

const tokenParams = t.Object({ token: t.String({ minLength: 40, maxLength: 64 }) });

export const invitationsController = new Elysia({
  prefix: "/invitations",
  detail: { tags: ["Invitaciones"], description: "Invitaciones de miembros." },
})
  .onError(errorHandler)
  .use(authPlugin)
  .post(
    "/",
    async ({ session, body, status }) => {
      if (!session?.companyId) return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
      return status(StatusCodes.CREATED, await InvitationsService.create(session.companyId, session, body));
    },
    { body: createInvitationSchema, requirePermission: Permission.INVITE_USER }
  )
  .get(
    "/:token",
    async ({ params, status }) => {
      const invitation = await InvitationsService.getByToken(params.token);
      if (!invitation) return status(StatusCodes.NOT_FOUND, { message: "La invitación no es válida o venció." });
      return invitation;
    },
    { params: tokenParams }
  )
  .post(
    "/:token/accept",
    async ({ params, body, session, status }) => {
      const result = await InvitationsService.accept(params.token, session, body);
      return status(StatusCodes.OK, result);
    },
    { params: tokenParams, body: acceptInvitationSchema }
  );
