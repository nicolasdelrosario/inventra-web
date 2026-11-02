## Context

Ver `proposal.md` y `specs/alertas-inventario/spec.md`. El esquema dispone de stock por producto/variante/almacén y lotes con fecha de vencimiento. No se observan módulos o tablas de alertas y notificaciones ni páginas correspondientes.

## Goals / Non-Goals

**Goals:**

- Derivar estados de alerta de datos de inventario vigentes, aislar consultas por tenant y evitar duplicación al recalcular.
- Mantener las notificaciones dentro del producto.

**Non-Goals:**

- Incorporar servicios de correo, mensajería externa o jobs de terceros.
- Añadir configuración de stock mínimo por almacén o reglas de compra automática.

## Decisions

- Calcular o reconciliar alertas desde stock/lotes existentes en vez de modificar las operaciones de inventario para producir side effects ajenos.
- La alerta de stock mínimo tiene identidad estable por empresa y producto; la alerta de lote por empresa, lote y tipo (vencido/próximo a vencer). La condición activa se reconcilia al consultar, y se conserva una identidad lógica estable a través de cambios de datos.
- La lectura se guarda por usuario separada del estado actual de la condición, de modo que los recálculos no borren lecturas.
- Se evalúa stock agregado sobre almacenes y variantes; lotes próximos a vencer incluyen desde hoy hasta 30 días inclusive. Las superficies de alertas, notificaciones o dashboard disparan la reconciliación; no hay proceso programado.
- Solo se generan alertas de lote cuando `currentQuantity > 0`; lotes vacíos y lotes sin fecha de vencimiento no requieren acción de inventario.
- La reconciliación debe ser transaccional e idempotente para evitar duplicados concurrentes y cerrar/resolver condiciones que dejaron de cumplirse.

## Risks / Trade-offs

- [Riesgo] Recalcular en cada apertura puede aumentar consultas y dejar alertas desactualizadas mientras nadie abre las superficies → [Mitigación] mantener consultas acotadas por empresa y medir antes de añadir un scheduler.
- [Riesgo] Un cambio de stock concurrente con la lectura puede dejar el aviso temporalmente desfasado → [Mitigación] actualizarlo en la siguiente apertura; no se coordina el lock de alertas con cada operación de inventario.
- [Riesgo] Una reconciliación concurrente puede duplicar alertas → [Mitigación] unicidad en base de datos y pruebas de concurrencia/idempotencia.

## Migration Plan

La capacidad requiere tablas aditivas para condiciones de alerta y estado de lectura por usuario, con claves foráneas y unicidad por empresa/identidad de condición. No hay datos actuales de alertas que migrar. La migración se entrega como artefacto y no se aplica en este cambio.

## Open Questions

- No hay preguntas bloqueantes. El recálculo ocurre al consultar superficies, sin job programado.
