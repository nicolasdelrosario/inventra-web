import { createSearchParamsCache, parseAsStringEnum } from "nuqs/server";
import z from "zod";

import { parseAsTablePage } from "@/lib/parsers";

export const inventoryAlertIdSchema = z.object({ id: z.uuid() });

export const unreadAlertCountSchema = z.object({ count: z.int().nonnegative() });

export const inventoryAlertReadSchema = z.object({
  expectedLastTriggeredAt: z.iso.datetime({ precision: 3 }),
});

export const inventoryAlertTypeSchema = z.enum([
  "stock_low",
  "lot_expired",
  "lot_expiring",
]);

export type InventoryAlertType = z.infer<typeof inventoryAlertTypeSchema>;

export const inventoryAlertSearchParamsCache = createSearchParamsCache({
  page: parseAsTablePage,
  tipo: parseAsStringEnum(inventoryAlertTypeSchema.options),
  estado: parseAsStringEnum(["sin-leer"]),
});
