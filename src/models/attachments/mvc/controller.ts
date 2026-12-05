import Elysia from "elysia";

import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import {
  type AttachmentEntityType,
  AttachmentsService,
  AttachmentStorageError,
} from "@/models/attachments/mvc/service";
import { attachmentIdHeader } from "@/models/attachments/schemas";
import { authPlugin } from "@/server/plugins/auth";

const types = ["product", "supplier", "movement", "purchaseOrder"] as const;
const readPermission = {
  product: Permission.READ_PRODUCT,
  supplier: Permission.READ_SUPPLIER,
  movement: Permission.READ_MOVEMENT,
  purchaseOrder: Permission.READ_ORDER,
};
const validId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    id
  );
const invalid = (status: 400 | 401 | 403 | 404 | 503, message: string) =>
  new Response(JSON.stringify({ message }), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
const ownerField = {
  product: "productId",
  supplier: "supplierId",
  movement: "movementId",
  purchaseOrder: "purchaseOrderId",
} as const;

function attachmentEntityType(row: {
  productId: string | null;
  supplierId: string | null;
  movementId: string | null;
  purchaseOrderId: string | null;
}) {
  return types.find((type) => row[ownerField[type]] !== null);
}

export const attachmentsController = new Elysia({ prefix: "/attachments" })
  .use(authPlugin)
  .get("/", async ({ query, session }) => {
    if (!session?.companyId) return invalid(401, "No autenticado");
    if (session.isDemo)
      return invalid(403, "Los adjuntos no están disponibles en la demo");
    const { entityType, entityId } = query;
    if (
      !entityType ||
      !types.includes(entityType as AttachmentEntityType) ||
      !entityId ||
      !validId(entityId)
    )
      return invalid(400, "Solicitud no válida");
    const type = entityType as AttachmentEntityType;
    if (!session.role || !hasPermission(session.role, readPermission[type]))
      return invalid(403, "Sin permiso");
    if (!(await AttachmentsService.owner(type, entityId, session.companyId)))
      return invalid(404, "No encontrado");
    return Response.json(
      await AttachmentsService.list(type, entityId, session.companyId),
      {
        headers: {
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        },
      }
    );
  })
  .get("/:id/download", async ({ params, session }) => {
    if (!session?.companyId) return invalid(401, "No autenticado");
    if (session.isDemo)
      return invalid(403, "Los adjuntos no están disponibles en la demo");
    if (!validId(params.id)) return invalid(404, "No encontrado");
    try {
      const result = await AttachmentsService.download(
        params.id,
        session.companyId,
        (row) => {
          const type = attachmentEntityType(row);
          return Boolean(
            type &&
            session.role &&
            hasPermission(session.role, readPermission[type])
          );
        }
      );
      if (!result) return invalid(404, "No encontrado");
      const { row, bytes } = result;
      const safeName = row.fileName.replace(
        /[^\x20-\x7e]|[\\"\r\n\u0000-\u001f\u007f]/g,
        "_"
      );
      return new Response(bytes, {
        headers: {
          [attachmentIdHeader]: row.id,
          "content-type": row.mimeType,
          "content-length": String(bytes.byteLength),
          "content-disposition": `attachment; filename="${safeName}"`,
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        },
      });
    } catch (error) {
      return error instanceof AttachmentStorageError
        ? invalid(
            503,
            "El almacenamiento de adjuntos no está disponible temporalmente"
          )
        : invalid(503, "No se pudo recuperar el adjunto temporalmente");
    }
  });
