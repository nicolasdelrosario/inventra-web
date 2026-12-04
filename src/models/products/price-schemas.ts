import * as z from "zod";

import { SOLES_AMOUNT_PATTERN, solesToCents } from "@/lib/money";

export const catalogPriceCentsSchema = z
  .number()
  .int({ error: "El precio debe estar expresado en céntimos enteros" })
  .positive({ error: "El precio debe ser mayor que S/ 0" })
  .max(2_147_483_647, { error: "El precio no puede superar S/ 21,474,836.47" });

export const catalogPriceInSolesSchema = z
  .string()
  .trim()
  .regex(SOLES_AMOUNT_PATTERN, {
    error: "Ingresa un precio con hasta dos decimales",
  })
  .transform(solesToCents)
  .pipe(catalogPriceCentsSchema);
