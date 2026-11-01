## 1. Decisiones y contratos

- [x] 1.1 Acordar reglas de edición/cancelación y sobre-recepción, y reflejarlas en `specs/ordenes-compra/spec.md`: solo `draft` se edita/cancela, y se rechaza sobre-recepción.
- [x] 1.2 Confirmar permisos existentes, clave persistente con registro de partidas y variante obligatoria, compatible con `unificar-operaciones-inventario`; las validaciones de referencias dentro del tenant se implementan y verifican en las tareas de dominio.

## 2. Dominio de órdenes

- [x] 2.1 Completar schemas, queries, forms, service y controller en `src/models/purchase-orders/` y `src/models/purchase-order-items/`, incluyendo schemas/repositorio de recepciones; validar referencias por tenant y permisos con pruebas unitarias e integración.
- [x] 2.2 Registrar el controlador en `src/app/api/[[...slugs]]/route.ts` y conectar listado/detalle con creación/edición de borradores, envío, cancelación y recepciones; el build confirma las rutas y no hay integración de correo externo.

## 3. Recepción e inventario

- [x] 3.1 Añadir tabla y migración aditiva de recepciones sin aplicarla; implementar recepción parcial/completa transaccional e idempotente por clave y partidas mediante `MovementsService.createInTransaction`.
- [x] 3.2 Añadir pruebas unitarias de acumulación/replay y una prueba de integración condicional para reintentos y claves concurrentes; la prueba comprueba una sola escritura de stock, lote, movimiento y kardex.
- [x] 3.3 Ejecutar la integración en una base desechable `tenant_test`; verificar el caso concurrente, sobre-recepción, rollback y cantidades finales de stock, lotes y kardex.

## 4. Verificación integrada

- [x] 4.1 Ejecutar pruebas focalizadas, `pnpm test`, `pnpm lint`, `pnpm typecheck` y `pnpm build`; verificar envío sin comunicación externa, aislamiento tenant y persistencia de costos en céntimos. La integración se ejecutó en una base PostgreSQL desechable de loopback.
