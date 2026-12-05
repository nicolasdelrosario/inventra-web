import z from "zod";

export const ONBOARDING_COMPANY_AVAILABLE = "ONBOARDING_COMPANY_AVAILABLE";

function normalizeOptionalText(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() || null : value;
}

const optionalText = z.preprocess(
  normalizeOptionalText,
  z.string().nullable().optional()
);

export const createCompanySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Ingresa el nombre de la empresa." })
    .meta({ description: "Nombre de la empresa" }),

  description: optionalText.meta({ description: "Descripción de la empresa" }),
  logoUrl: optionalText.meta({ description: "URL del logo de la empresa" }),

  country: z
    .string()
    .trim()
    .min(2, { error: "Ingresa al menos dos caracteres para el país." })
    .meta({ description: "País de la empresa" }),

  ruc: z.preprocess(
    normalizeOptionalText,
    z.string().regex(/^\d{11}$/, { error: "El RUC debe tener 11 dígitos." }).nullable().optional()
  ).meta({ description: "RUC de la empresa (Perú: 11 dígitos)" }),

  industry: optionalText.meta({ description: "Sector / industria" }),

  email: z.preprocess(
    normalizeOptionalText,
    z.email({ error: "Ingresa un correo electrónico válido." }).nullable().optional()
  ).meta({ description: "Correo de contacto de la empresa" }),
});

export const updateCompanySchema = createCompanySchema.partial();

export type CreateCompanySchema = z.infer<typeof createCompanySchema>;
export type UpdateCompanySchema = z.infer<typeof updateCompanySchema>;
