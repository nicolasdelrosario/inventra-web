import { z } from "zod";

import { UserRole } from "@/core/constants";

export const CompanySchema = z.object({
  id: z.uuid().meta({ description: "ID de la empresa" }),
  name: z
    .string()
    .min(2, { error: "Nombre muy corto" })
    .trim()
    .meta({ description: "Nombre de la empresa" }),
  description: z
    .string()
    .nullable()
    .meta({ description: "Descripción de la empresa" }),
  logoUrl: z
    .url()
    .nullable()
    .meta({ description: "URL del logo de la empresa" }),
  ruc: z
    .string()
    .length(11, { error: "El RUC debe tener 11 dígitos" })
    .regex(/^\d+$/, { error: "El RUC solo debe contener números" })
    .nullable()
    .meta({ description: "RUC de la empresa (Perú: 11 dígitos)" }),

  country: z
    .string()
    .min(2, { error: "País es requerido" })
    .meta({ description: "País de la empresa" }),
  industry: z.string().nullable().meta({ description: "Sector / industria" }),
  email: z
    .email({ error: "Email inválido" })
    .nullable()
    .meta({ description: "Email de contacto de la empresa" }),
});

export const createCompanySchema = CompanySchema.omit({ id: true });
export const updateCompanySchema = createCompanySchema.partial();

export const inviteMemberSchema = z.object({
  email: z
    .email({ error: "Email inválido" })
    .trim()
    .meta({ description: "Email del usuario a invitar" }),
  role: z.enum(UserRole).meta({ description: "Rol que tendrá en la empresa" }),
});

export const changeMemberRoleSchema = z.object({
  role: z.enum(UserRole).meta({ description: "Nuevo rol del miembro" }),
});

export type Company = z.infer<typeof CompanySchema>;
export type CreateCompanySchema = z.infer<typeof createCompanySchema>;
export type UpdateCompanySchema = z.infer<typeof updateCompanySchema>;
export type InviteMemberSchema = z.infer<typeof inviteMemberSchema>;
export type ChangeMemberRoleSchema = z.infer<typeof changeMemberRoleSchema>;
