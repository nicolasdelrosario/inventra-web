import z from "zod";

export const ONBOARDING_COMPANY_AVAILABLE = "ONBOARDING_COMPANY_AVAILABLE";

export const createCompanySchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre de la empresa" }),

  description: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "Descripción de la empresa" }),

  logoUrl: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "URL del logo de la empresa" }),

  country: z
    .string()
    .min(2, { error: "País es requerido" })
    .meta({ description: "País de la empresa" }),

  ruc: z
    .string()
    .trim()
    .length(11, { error: "El RUC debe tener 11 dígitos" })
    .regex(/^\d+$/, { error: "El RUC solo debe contener números" })
    .nullable()
    .optional()
    .meta({ description: "RUC de la empresa (Perú: 11 dígitos)" }),

  industry: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "Sector / industria" }),

  email: z
    .email({ error: "Email inválido" })
    .nullable()
    .optional()
    .meta({ description: "Email de contacto de la empresa" }),
});

export const updateCompanySchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .optional()
    .meta({ description: "Nombre de la empresa" }),

  description: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "Descripción de la empresa" }),

  logoUrl: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "URL del logo de la empresa" }),

  country: z
    .string()
    .min(2, { error: "País es requerido" })
    .optional()
    .meta({ description: "País de la empresa" }),

  ruc: z
    .string()
    .trim()
    .length(11, { error: "El RUC debe tener 11 dígitos" })
    .regex(/^\d+$/, { error: "El RUC solo debe contener números" })
    .nullable()
    .optional()
    .meta({ description: "RUC de la empresa (Perú: 11 dígitos)" }),

  industry: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "Sector / industria" }),

  email: z
    .email({ error: "Email inválido" })
    .nullable()
    .optional()
    .meta({ description: "Email de contacto de la empresa" }),
});

export type CreateCompanySchema = z.infer<typeof createCompanySchema>;
export type UpdateCompanySchema = z.infer<typeof updateCompanySchema>;
