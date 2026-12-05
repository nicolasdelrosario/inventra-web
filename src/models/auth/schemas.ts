import { z } from "zod";

import { authSessionSchema, sessionSchema } from "@/core/session";

export const loginConfirmationSchema = z.object({
  user: sessionSchema.pick({ userId: true, email: true }),
  companiesCount: z.int().nonnegative(),
});

export const companySwitchConfirmationSchema = authSessionSchema.pick({
  companyId: true,
  userId: true,
  role: true,
});

export const loginSchema = z.object({
  email: z
    .email({ error: "Email inválido" })
    .trim()
    .toLowerCase()
    .meta({ description: "Correo electrónico del usuario" }),
  password: z
    .string()
    .min(6, { error: "La contraseña debe tener al menos 6 caracteres" })
    .trim()
    .meta({ description: "Contraseña del usuario" }),
});

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, { error: "Nombre muy corto" })
    .trim()
    .meta({ description: "Nombre del usuario" }),
  paternalLastName: z
    .string()
    .min(2, { error: "Apellido paterno muy corto" })
    .trim()
    .meta({ description: "Apellido paterno del usuario" }),
  maternalLastName: z
    .string()
    .min(2, { error: "Apellido materno muy corto" })
    .trim()
    .meta({ description: "Apellido materno del usuario" }),
  email: z
    .email({ error: "Email inválido" })
    .trim()
    .toLowerCase()
    .meta({ description: "Correo electrónico del usuario" }),
  password: z
    .string()
    .min(6, { error: "La contraseña debe tener al menos 6 caracteres" })
    .trim()
    .meta({ description: "Contraseña del usuario" }),
});

export const forgotPasswordSchema = z.object({
  email: z
    .email({ error: "Email inválido" })
    .trim()
    .toLowerCase()
    .meta({ description: "Correo electrónico del usuario" }),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, { error: "Token requerido" }),
  password: z
    .string()
    .trim()
    .min(6, { error: "La contraseña debe tener al menos 6 caracteres" })
    .meta({ description: "Nueva contraseña" }),
});

export const passwordUpdatedCode = "PASSWORD_UPDATED";
export const passwordResetConfirmationSchema = z.object({ code: z.literal(passwordUpdatedCode) });

export type LoginSchema = z.infer<typeof loginSchema>;
export type RegisterSchema = z.infer<typeof registerSchema>;
export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;
