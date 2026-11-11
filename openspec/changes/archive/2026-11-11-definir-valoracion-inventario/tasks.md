## 1. Acuerdo de dominio
- [x] 1.1 Aprobado para control interno, no contable: promedio ponderado por variante+almacén; las entradas capturan costo en PEN, las salidas usan el promedio vigente y las transferencias conservan el costo; sin backfill de legado.
- [x] 1.2 Precisión de céntimos con redondeo al entero más próximo; valorización actual por variante+almacén y acumulación histórica en Kardex. El valor desconocido no se presenta como cero.
- [x] 1.4 Una salida no puede exceder unidades ni dejar valor Kardex negativo; el costo de salida se asigna proporcional al saldo anterior y liquidar el saldo consume el valor exacto. Se añade prueba de entrada 100/salida 200 y de liquidación.
- [x] 1.3 Aprobada la revisión: reemplazar explícitamente la omisión de valoración en la spec principal por una valoración de uso interno, condicionada a datos completos y permisos.
## 2. Validación e implementación posterior
- [x] 2.1 Definidos escenarios de tenant, `VIEW_REPORTS`, costo legado desconocido, transferencias, redondeo e integridad stock/Kardex.
- [x] 2.2 Implementado en Kardex/dashboard; verificación: `pnpm exec eslint` sobre los archivos afectados, `pnpm exec tsc --noEmit`, `pnpm build` y `node --import tsx --test tests/*.test.ts` (90 aprobadas, 19 omitidas por requerir servicios externos, 0 fallidas).
