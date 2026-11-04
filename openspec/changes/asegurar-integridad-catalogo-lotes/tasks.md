## 1. Inventario y compatibilidad

- [x] 1.1 Revisar esquemas, callers y transacciones de productos, lotes, opciones y variantes; documentar los límites numéricos de dominio con pruebas o contrato existente. Los precios y umbrales se almacenan como `integer` PostgreSQL (máximo 2 147 483 647); los precios conservan positividad y los umbrales permiten cero.
- [ ] 1.2 Comprobar datos existentes para referencias huérfanas, cardinalidad y saldos incompatibles; verificar que el análisis no modifica datos.

## 2. Integridad de catálogo y lotes

- [ ] 2.1 Implementar cambio atómico de `hasLots` con control de saldos y concurrencia; probar rechazo y ausencia de cambios parciales.
- [ ] 2.2 Impedir pérdida de valores de opción referenciados y asociaciones múltiples por opción; probar referencias cruzadas de producto y tenant.
- [x] 2.3 Validar precios y umbrales enteros y límites en creación/actualización; probar fracciones, negativos y extremos.

## 3. Persistencia y verificación

- [x] 3.1 No se requieren cambios de esquema: las referencias se protegen transaccionalmente en los servicios y las validaciones usan los límites del tipo ya persistido; no se añadió backfill.
- [x] 3.2 Ejecutar las verificaciones locales disponibles: `tests/catalog-integer-validation.test.ts` pasó (2/2); ESLint y `tsc --noEmit` finalizaron correctamente.
- [ ] 3.3 Ejecutar pruebas de integración de dominio y concurrencia con PostgreSQL local desechable; resolver fallos sin modificar datos de producción.
