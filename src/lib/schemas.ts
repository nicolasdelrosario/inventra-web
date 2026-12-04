import z from "zod";

export const idParamsSchema = z.object({ id: z.uuid() });
export const bulkDeleteIdsSchema = z.object({ ids: z.array(z.uuid()).min(1).max(100) });
export const errorResponseSchema = z.object({ message: z.string() });
