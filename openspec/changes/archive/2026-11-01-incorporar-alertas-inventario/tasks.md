## 1. Decisiones de producto

- [x] 1.1 Acordar ventana de 30 días, recálculo al abrir alertas/notificaciones/dashboard, mínimo global por producto sobre almacenes y variantes, y lectura por usuario; reflejar las decisiones en propuesta, spec y diseño.

## 2. Persistencia y dominio

- [x] 2.1 Diseñar almacenamiento aditivo de alertas por empresa/condición y lectura por usuario; verificar migración y unicidad con la integración sin aplicar migraciones.
- [x] 2.2 Crear schemas, queries, servicio y controlador para condiciones de stock y lotes; comprobar aislamiento por empresa, validación de ID y permisos.
- [x] 2.3 Implementar reconciliación idempotente serializada por empresa y lectura por usuario; verificar deduplicación, resolución/reactivación y que leer no altera existencias.

## 3. Superficies y verificación

- [x] 3.1 Conectar alertas a las superficies de alertas, notificaciones y dashboard, sin proveedor externo; verificar aislamiento de tenant.
- [x] 3.2 Añadir pruebas de umbrales, vencimientos, deduplicación, tenant y permisos; ejecutar pruebas focalizadas, `pnpm test`, `pnpm lint`, `pnpm typecheck` y `pnpm build`.
