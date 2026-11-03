import Elysia from "elysia";

import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import {
  type AttachmentEntityType,
  AttachmentNotFoundError,
  AttachmentsService,
  AttachmentStorageError,
  AttachmentValidationError,
} from "@/models/attachments/mvc/service";
import { authPlugin } from "@/server/plugins/auth";

const types = ["product", "supplier", "movement", "purchaseOrder"] as const;
const readPermission = { product: Permission.READ_PRODUCT, supplier: Permission.READ_SUPPLIER, movement: Permission.READ_MOVEMENT, purchaseOrder: Permission.READ_ORDER };
const writePermission = { product: Permission.UPDATE_PRODUCT, supplier: Permission.UPDATE_SUPPLIER, movement: Permission.CREATE_MOVEMENT, purchaseOrder: Permission.UPDATE_ORDER };
const validId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const invalid = (status: 400 | 401 | 403 | 404 | 413 | 503, message: string) => new Response(JSON.stringify({ message }), { status, headers: { "content-type": "application/json", "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
class MultipartTooLargeError extends Error {}
const ownerField = { product: "productId", supplier: "supplierId", movement: "movementId", purchaseOrder: "purchaseOrderId" } as const;

function attachmentEntityType(row: { productId: string | null; supplierId: string | null; movementId: string | null; purchaseOrderId: string | null }) {
  return types.find((type) => row[ownerField[type]] !== null);
}

export async function readMultipartBody(request: Request, maxBytes = 10 * 1024 * 1024 + 64 * 1024) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) throw new RangeError("Unsupported content type");
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maxBytes)) throw new RangeError("Request too large");
  if (!request.body) throw new RangeError("Missing body");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
      throw new MultipartTooLargeError("Multipart request exceeded its byte limit");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return new Request(request.url, { method: "POST", headers: request.headers, body });
}

export const attachmentsController = new Elysia({ prefix: "/attachments" }).use(authPlugin)
  .get("/", async ({ query, session }) => {
    if (!session?.companyId) return invalid(401, "No autenticado");
    const { entityType, entityId } = query;
    if (!entityType || !types.includes(entityType as AttachmentEntityType) || !entityId || !validId(entityId)) return invalid(400, "Solicitud no válida");
    const type = entityType as AttachmentEntityType;
    if (!session.role || !hasPermission(session.role, readPermission[type])) return invalid(403, "Sin permiso");
    if (!await AttachmentsService.owner(type, entityId, session.companyId)) return invalid(404, "No encontrado");
    return Response.json(await AttachmentsService.list(type, entityId, session.companyId), {
      headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
    });
  })
  .post("/", async ({ request, session }) => {
    if (!session?.companyId) return invalid(401, "No autenticado");
    let uploadStarted = false;
    try {
      const boundedRequest = await readMultipartBody(request);
      const form = await boundedRequest.formData();
      if ([...form.keys()].some((key) => !["file", "entityType", "entityId"].includes(key)) || form.getAll("file").length !== 1 || form.getAll("entityType").length !== 1 || form.getAll("entityId").length !== 1) return invalid(400, "Solicitud no válida");
      const entityType = form.get("entityType");
      const entityId = form.get("entityId");
      const file = form.get("file");
      if (typeof entityType !== "string" || !types.includes(entityType as AttachmentEntityType) || typeof entityId !== "string" || !validId(entityId) || !(file instanceof File)) return invalid(400, "Solicitud no válida");
      const type = entityType as AttachmentEntityType;
      if (!session.role || !hasPermission(session.role, writePermission[type])) return invalid(403, "Sin permiso");
      if (!await AttachmentsService.owner(type, entityId, session.companyId)) return invalid(404, "No encontrado");
      if (!file.size || file.size > 10 * 1024 * 1024) return invalid(file.size ? 413 : 400, "Archivo no válido");
      uploadStarted = true;
      await AttachmentsService.upload({ entityType: type, entityId, companyId: session.companyId, fileName: file.name, mimeType: file.type, bytes: new Uint8Array(await file.arrayBuffer()) });
      return new Response(null, { status: 201, headers: { "cache-control": "private, no-store" } });
    } catch (error) {
      if (error instanceof MultipartTooLargeError || (error instanceof RangeError && error.message === "Request too large")) return invalid(413, "Archivo demasiado grande");
      if (error instanceof AttachmentStorageError) return invalid(503, "El almacenamiento de adjuntos no está disponible temporalmente");
      if (error instanceof AttachmentNotFoundError) return invalid(404, "No encontrado");
      if (error instanceof AttachmentValidationError || error instanceof RangeError) return invalid(400, "Archivo no válido");
      if (uploadStarted) return invalid(503, "No se pudo guardar el adjunto temporalmente");
      return invalid(400, "No se pudo procesar el adjunto");
    }
  })
  .get("/:id/download", async ({ params, session }) => {
    if (!session?.companyId) return invalid(401, "No autenticado");
    if (!validId(params.id)) return invalid(404, "No encontrado");
    try {
      const result = await AttachmentsService.download(params.id, session.companyId, (row) => {
        const type = attachmentEntityType(row);
        return Boolean(type && session.role && hasPermission(session.role, readPermission[type]));
      });
      if (!result) return invalid(404, "No encontrado");
      const { row, bytes } = result;
      const safeName = row.fileName.replace(/[^\x20-\x7e]|[\\"\r\n\u0000-\u001f\u007f]/g, "_");
      const body = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(body).set(bytes);
      return new Response(body, { headers: { "content-type": row.mimeType, "content-length": String(bytes.byteLength), "content-disposition": `attachment; filename="${safeName}"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
    } catch (error) {
      return error instanceof AttachmentStorageError
        ? invalid(503, "El almacenamiento de adjuntos no está disponible temporalmente")
        : invalid(503, "No se pudo recuperar el adjunto temporalmente");
    }
  })
  .delete("/:id", async ({ params, session }) => {
    if (!session?.companyId) return invalid(401, "No autenticado");
    if (!validId(params.id)) return invalid(404, "No encontrado");
    try {
      const removed = await AttachmentsService.remove(params.id, session.companyId, (row) => {
        const type = attachmentEntityType(row);
        return Boolean(type && session.role && hasPermission(session.role, writePermission[type]));
      });
      return removed ? new Response(null, { status: 204 }) : invalid(404, "No encontrado");
    } catch {
      return invalid(503, "No se pudo eliminar el adjunto temporalmente");
    }
  });
