import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { UserRole } from "@/core/constants";
import { Permission } from "@/lib/rbac/permissions";
import { CustomFieldsService } from "@/models/custom-fields/mvc/service";
import { customFieldDefinitionSchema, customFieldIdSchema, updateCustomFieldDefinitionSchema } from "@/models/custom-fields/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const customFieldsController = new Elysia({ prefix: "/product-custom-fields" })
  .onError(errorHandler)
  .use(authPlugin)
  .get("/", async ({ session, status }) => {
    if (!session?.companyId) return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
    return status(StatusCodes.OK, await CustomFieldsService.get(session.companyId));
  }, { requirePermission: Permission.READ_PRODUCT })
  .post("/", async ({ session, body, status }) => {
    if (!session?.companyId) return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
    if (!session.role || ![UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(session.role)) return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });
    const created = await CustomFieldsService.create(body, session.companyId);
    return status(StatusCodes.CREATED, created);
  }, { requirePermission: Permission.MANAGE_CUSTOM_FIELDS, body: customFieldDefinitionSchema })
  .patch("/:id", async ({ session, params, body, status }) => {
    if (!session?.companyId) return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
    if (!session.role || ![UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(session.role)) return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });
    return status(StatusCodes.OK, await CustomFieldsService.update(params.id, body, session.companyId));
  }, { requirePermission: Permission.MANAGE_CUSTOM_FIELDS, params: customFieldIdSchema, body: updateCustomFieldDefinitionSchema })
  .delete("/:id", async ({ session, params, status }) => {
    if (!session?.companyId) return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
    if (!session.role || ![UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(session.role)) return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });
    await CustomFieldsService.delete(params.id, session.companyId);
    return status(StatusCodes.NO_CONTENT);
  }, { requirePermission: Permission.MANAGE_CUSTOM_FIELDS, params: customFieldIdSchema });
