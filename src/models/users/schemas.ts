import * as z from "zod";

export const createUserSchema = z.object({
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

  avatar: z
    .url({ error: "URL inválida" })
    .nullable()
    .meta({ description: "URL de la imagen del usuario" }),

  email: z
    .email({ error: "Email inválido" })
    .meta({ description: "Email del usuario" }),

  password: z
    .string()
    .min(8, { error: "Contraseña muy corta" })
    .trim()
    .meta({ description: "Contraseña del usuario" }),

  isActive: z.boolean().meta({ description: "Estado del usuario" }),
});

export const updateUserSchema = z.object({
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

  avatar: z
    .url({ error: "URL inválida" })
    .nullable()
    .meta({ description: "URL de la imagen del usuario" }),

  email: z
    .email({ error: "Email inválido" })
    .meta({ description: "Email del usuario" }),

  password: z
    .string()
    .min(8, { error: "Contraseña muy corta" })
    .trim()
    .optional()
    .nullable()
    .or(z.literal(""))
    .meta({ description: "Contraseña del usuario" }),

  isActive: z.boolean().meta({ description: "Estado del usuario" }),
});

export type CreateUserSchema = z.infer<typeof createUserSchema>;
export type UpdateUserSchema = z.infer<typeof updateUserSchema>;
