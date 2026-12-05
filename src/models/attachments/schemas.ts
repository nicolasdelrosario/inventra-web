import * as z from "zod";

export const attachmentIdHeader = "x-inventra-attachment-id";

export const attachmentListSchema = z.array(z.object({
  id: z.uuid(),
  fileName: z.string(),
  sizeBytes: z.int().positive(),
}));

export type AttachmentMetadata = z.infer<typeof attachmentListSchema>[number];
