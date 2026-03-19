import z from "zod";

export const UsuarioSchema = z.object({
  id: z.uuid().meta({ description: "ID del usuario" }),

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
    .optional()
    .meta({ description: "URL de la imagen del usuario" }),

  email: z
    .email({ error: "Email inválido" })
    .meta({ description: "Email del usuario" }),
  password: z
    .string()
    .min(8, { error: "Contraseña muy corta" })
    .meta({ description: "Contraseña del usuario" }),

  isActive: z
    .boolean()
    .meta({ description: "Indica si el usuario está activo" }),
});

export const CreateUsuarioSchema = UsuarioSchema.omit({
  id: true,
  isActive: true,
});
export const UpdateUsuarioSchema = UsuarioSchema.partial();

export type Usuario = z.infer<typeof UsuarioSchema>;
export type CreateUsuario = z.infer<typeof CreateUsuarioSchema>;
export type UpdateUsuario = z.infer<typeof UpdateUsuarioSchema>;
