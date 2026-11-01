## Context

Ver `proposal.md` para motivación y `specs/ordenes-compra/spec.md` para el contrato. El esquema ya contiene `purchase_orders` y `purchase_order_items`; sus valores de estado actuales son `draft`, `sent`, `partial`, `received` y `cancelled`. Los archivos de schemas, queries, forms, controller y service de órdenes están vacíos. La API registra controladores en `src/app/api/[[...slugs]]/route.ts` y movimientos/kardex ya tienen flujos de dominio propios.

## Goals / Non-Goals

**Goals:**
- Integrar órdenes y recepciones con la autorización y las operaciones de inventario que correspondan.
- Asegurar que la escritura de recepción, el acumulado recibido y el único efecto de inventario compartan una frontera transaccional e idempotente.
- Persistir una clave y el detalle de cada recepción para que reintentos sobrevivan al proceso y a solicitudes concurrentes.

**Non-Goals:**
- Crear tablas para estados ya representados por enums ni sustituir movimientos/kardex por registros paralelos.
- Editar o cancelar órdenes fuera de `draft`; enviar solo cambia estado y no produce comunicaciones externas.

## Decisions

- Reutilizar los registros y enum existentes antes de proponer cambios de esquema, porque el estado y las partidas ya están modelados.
- Exigir un `variantId` existente por partida y validar que pertenece al producto y empresa. No crear variantes implícitas ni hacer nullable la variante en stock, movimientos o kardex.
- Tratar `unificar-operaciones-inventario` como el único camino para aplicar recepciones al stock/lotes/kardex, en lugar de actualizar cantidades directamente.
- Asegurar idempotencia con un registro de recepción y sus partidas, único por empresa y clave estable. Guardar junto con el movimiento de inventario en una transacción; el mismo contenido reintentado devuelve el resultado guardado y el mismo key con otro contenido es conflicto.
- Reutilizar permisos existentes: `READ_ORDER`, `CREATE_ORDER`, `UPDATE_ORDER`, `APPROVE_ORDER`, `RECEIVE_ORDER` y `DELETE_ORDER`, respectivamente para leer, crear, editar borrador, enviar, recibir y cancelar borrador.
- Usar costos enteros en céntimos, de acuerdo con el esquema del proyecto.
- Solo `draft` admite edición/cancelación; `sent` admite recepción, `partial` admite recepciones restantes, y `received`/`cancelled` son terminales. Rechazar sobre-recepción.

## Risks / Trade-offs

- [Riesgo] Una recepción duplicada altera existencias y kardex → [Mitigación] transacción, idempotencia y prueba de reintentos concurrentes.
- [Riesgo] Referencias cruzadas entre empresas en proveedor/producto/variante/almacén → [Mitigación] validar pertenencia de cada referencia en servidor.
- [Riesgo] `purchase_order_items.variant_id` permite null mientras stock/movimientos/kardex requieren variante → [Mitigación] validar variante requerida en creación/edición y no aceptar partidas no recepcionables.
- [Riesgo] Clave idempotente reutilizada con contenido diferente → [Mitigación] comparar las partidas registradas y rechazar el conflicto sin escrituras.

## Migration Plan

Preparar una migración aditiva para guardar cabecera y partidas de recepción con clave idempotente única por empresa y referencia a la operación de inventario. No aplicar migraciones ni modificar datos durante desarrollo; la migración no debe reescribir órdenes ni inventario existente.

## Open Questions

- Decisiones resueltas: solo `draft` es editable/cancelable; se rechaza sobre-recepción; se usan permisos existentes; las recepciones tienen clave persistente y registro de partidas.
