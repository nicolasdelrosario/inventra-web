import { z } from "zod";

import { UserRole } from "./constants";

export const sessionSchema = z.object({
  userId: z.string(),
  email: z.email(),
  name: z.string(),
  sessionVersion: z.number().int().nonnegative(),
  companyId: z.string().optional(),
  role: z.enum(UserRole).optional(),
  isDemo: z.boolean().optional(),
  demoExpiresAt: z.number().int().optional(),
});

export const authSessionSchema = sessionSchema.extend({
  companyId: z.string(),
  role: z.enum(UserRole),
});

export type Session = z.infer<typeof sessionSchema>;
export type AuthSession = z.infer<typeof authSessionSchema>;

export function isSessionVersionCurrent(
  tokenVersion: number,
  currentVersion: number
) {
  return tokenVersion === currentVersion;
}
