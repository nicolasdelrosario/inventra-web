## 1. Inventario y compatibilidad

- [x] 1.1 Revisar esquemas, callers y transacciones de productos, lotes, opciones y variantes; documentar los límites numéricos de dominio con pruebas o contrato existente. Los precios y umbrales se almacenan como `integer` PostgreSQL (máximo 2 147 483 647); los precios conservan positividad y los umbrales permiten cero.
- [ ] 1.2 Comprobar datos existentes para referencias huérfanas, cardinalidad y saldos incompatibles; verificar que el análisis no modifica datos.

## 2. Integridad de catálogo y lotes

- [x] 2.1 Implementar cambio transaccional de `hasLots`: `ProductsService.update` bloquea la fila del producto, lee saldos y rechaza incompatibilidades antes de actualizar; `MovementsService.createInTransaction` bloquea el mismo producto antes de cambiar inventario. La prueba de rechazo y ausencia de cambios parciales queda pendiente con PostgreSQL en 3.3.
- [x] 2.2 Implementar guards para valores de opción referenciados y asociaciones múltiples por opción. Revisados `ProductVariantsService.validateReferences` y `ProductOptionsService.update/delete`; las pruebas de referencias cruzadas producto/tenant quedan pendientes con PostgreSQL en 3.3.
- [x] 2.3 Validar precios y umbrales enteros y límites en creación/actualización; probar fracciones, negativos y extremos.

## 3. Persistencia y verificación

- [x] 3.1 No se requieren cambios de esquema: las referencias se protegen transaccionalmente en los servicios y las validaciones usan los límites del tipo ya persistido; no se añadió backfill.
- [x] 3.2 Ejecutar las verificaciones locales disponibles: `tests/catalog-integer-validation.test.ts` pasó (2/2); ESLint y `tsc --noEmit` finalizaron correctamente.
- [ ] 3.3 Ejecutar pruebas de integración de dominio y concurrencia con PostgreSQL local desechable; cubrir rechazo sin cambios parciales, referencias cruzadas de producto/tenant y serialización frente a movimientos; resolver fallos sin modificar datos de producción.
