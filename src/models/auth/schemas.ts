import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .email({ message: "Email inválido" })
    .min(1, { message: "El email es requerido" })
    .trim()
    .meta({ description: "Correo electrónico del usuario" }),
  password: z
    .string()
    .min(6, { message: "La contraseña debe tener al menos 6 caracteres" })
    .trim()
    .meta({ description: "Contraseña del usuario" }),
});

export type LoginSchema = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, { message: "Nombre muy corto" })
    .trim()
    .meta({ description: "Nombre del usuario" }),
  firstLastName: z
    .string()
    .min(2, { message: "Apellido paterno muy corto" })
    .trim()
    .meta({ description: "Apellido paterno del usuario" }),
  secondLastName: z
    .string()
    .min(2, { message: "Apellido materno muy corto" })
    .trim()
    .meta({ description: "Apellido materno del usuario" }),
  email: z
    .email({ message: "Email inválido" })
    .trim()
    .meta({ description: "Correo electrónico del usuario" }),
  password: z
    .string()
    .min(6, { message: "La contraseña debe tener al menos 6 caracteres" })
    .trim()
    .meta({ description: "Contraseña del usuario" }),
});

export type RegisterSchema = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .email({ message: "Email inválido" })
    .trim()
    .meta({ description: "Correo electrónico del usuario" }),
});

export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string(),
  password: z
    .string()
    .min(6, { message: "La contraseña debe tener al menos 6 caracteres" })
    .trim()
    .meta({ description: "Contraseña del usuario" }),
});

export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;

export const baseLoginUsuarioSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
});

export type BaseLoginUsuario = z.infer<typeof baseLoginUsuarioSchema>;
