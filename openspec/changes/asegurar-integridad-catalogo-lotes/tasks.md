## 1. Inventario y compatibilidad

- [ ] 1.1 Revisar esquemas, callers y transacciones de productos, lotes, opciones y variantes; documentar los límites numéricos de dominio con pruebas o contrato existente.
- [ ] 1.2 Comprobar datos existentes para referencias huérfanas, cardinalidad y saldos incompatibles; verificar que el análisis no modifica datos.

## 2. Integridad de catálogo y lotes

- [ ] 2.1 Implementar cambio atómico de `hasLots` con control de saldos y concurrencia; probar rechazo y ausencia de cambios parciales.
- [ ] 2.2 Impedir pérdida de valores de opción referenciados y asociaciones múltiples por opción; probar referencias cruzadas de producto y tenant.
- [ ] 2.3 Validar precios y umbrales enteros y límites en creación/actualización; probar fracciones, negativos y extremos.

## 3. Persistencia y verificación

- [ ] 3.1 Si hacen falta cambios de esquema, añadir solo migraciones no destructivas y verificar preservación de asociaciones e historial; no incluir backfill automático.
- [ ] 3.2 Ejecutar pruebas focalizadas de dominio y concurrencia, `pnpm typecheck` y `pnpm lint`; resolver fallos sin modificar datos de producción.
