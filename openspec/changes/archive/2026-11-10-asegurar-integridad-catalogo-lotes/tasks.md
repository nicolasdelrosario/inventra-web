## 1. Inventario y compatibilidad

- [x] 1.1 Revisar esquemas, callers y transacciones de productos, lotes, opciones y variantes; documentar los límites numéricos de dominio con pruebas o contrato existente. Los precios y umbrales se almacenan como `integer` PostgreSQL (máximo 2 147 483 647); los precios conservan positividad y los umbrales permiten cero.
- [x] 1.2 Auditoría de solo lectura en PostgreSQL local `inventra_db`: 3 usuarios/3 empresas, 2 productos/1 variante/1 almacén, 1 stock, 0 lotes, 1 movimiento/partida/Kardex. Sin emails duplicados normalizados, referencias tenant cruzadas, cantidades negativas ni Kardex negativo; se detectó una fila de stock positivo sin valoración monetaria confiable. No se modificaron datos; las verificaciones de lotes no tienen filas que evaluar.

## 2. Integridad de catálogo y lotes

- [x] 2.1 Implementar cambio transaccional de `hasLots`: `ProductsService.update` bloquea la fila del producto, lee saldos y rechaza incompatibilidades antes de actualizar; `MovementsService.createInTransaction` bloquea el mismo producto antes de cambiar inventario. Rechazo, rollback y serialización comprobados en PostgreSQL en 3.3.
- [x] 2.2 Implementar guards para valores de opción referenciados y asociaciones múltiples por opción. Revisados `ProductVariantsService.validateReferences` y `ProductOptionsService.update/delete`; referencias cruzadas de producto/tenant comprobadas en PostgreSQL en 3.3.
- [x] 2.3 Validar precios y umbrales enteros y límites en creación/actualización; probar fracciones, negativos y extremos.

## 3. Persistencia y verificación

- [x] 3.1 No se requieren cambios de esquema: las referencias se protegen transaccionalmente en los servicios y las validaciones usan los límites del tipo ya persistido; no se añadió backfill.
- [x] 3.2 Ejecutar las verificaciones locales disponibles: `tests/catalog-integer-validation.test.ts` pasó (2/2); ESLint y `tsc --noEmit` finalizaron correctamente.
- [x] 3.3 Ejecutar `tests/tenant-isolation.integration.test.ts` en PostgreSQL 16 desechable: rechazo sin cambios parciales, referencias cruzadas producto/tenant y carrera concurrente entre activar `hasLots` e ingresar stock. Resultado: 1 aprobada, 0 fallidas.
