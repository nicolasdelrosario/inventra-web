import { z } from "zod";

import { UserRole } from "./constants";

export const sessionSchema = z.object({
  userId: z.string(),
  email: z.email(),
  name: z.string(),
  companyId: z.string().optional(),
  role: z.enum(UserRole).optional(),
});

export type Session = z.infer<typeof sessionSchema>;
