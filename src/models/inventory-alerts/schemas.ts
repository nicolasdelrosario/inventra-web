import z from "zod";

export const inventoryAlertIdSchema = z.object({ id: z.uuid() });

export const inventoryAlertReadSchema = z.object({
  expectedLastTriggeredAt: z.iso.datetime({ precision: 3 }),
});

export const inventoryAlertTypeSchema = z.enum([
  "stock_low",
  "lot_expired",
  "lot_expiring",
]);

export type InventoryAlertType = z.infer<typeof inventoryAlertTypeSchema>;
