## Why

README define alertas de stock bajo y lotes vencidos o por vencer, visibles en notificaciones y dashboard, pero no hay módulos de alertas/notificaciones ni rutas de página implementados. La capacidad propuesta hará visibles condiciones de inventario accionables dentro de la empresa.

## What Changes

- Detectar alertas de stock mínimo y de lotes vencidos o próximos a vencer dentro del tenant.
- Permitir consultar y marcar como leídas las notificaciones internas, con deduplicación y recálculo que no multipliquen alertas de una misma condición.
- Reflejar las alertas en las superficies ya previstas por el README sin asumir proveedores, trabajos externos ni correo.
- Considerar “por vencer” los próximos 30 días y reconciliar al abrir alertas, notificaciones o dashboard, sin job programado.
- Comparar `products.minStock` con el stock total del producto en todos sus almacenes y variantes; conservar la lectura de cada notificación por usuario.
- Fuera de alcance: notificaciones a terceros, mensajería/email externo, reglas automáticas de compra y configuración no acordada.

## Acceptance Criteria

- Usuarios autorizados consultan alertas de stock mínimo y de lotes vencidos o por vencer sin acceder a datos de otras empresas.
- Usuarios sin permiso de lectura de alertas no pueden consultar condiciones de inventario ni notificaciones con sus detalles.
- Las notificaciones internas pueden marcarse como leídas y los recálculos no duplican una misma alerta activa.
- Los lotes que vencen hoy o en los próximos 30 días aparecen como vencidos o por vencer; el stock bajo se calcula globalmente por producto (`stock total < minStock`).
- Abrir alertas o dashboard reconcilia las condiciones sin duplicar alertas activas; marcar una notificación como leída afecta solo al usuario actual.
- No se envían notificaciones a servicios externos.

## Capabilities

### New Capabilities

- `alertas-inventario`: Alertas internas derivadas del stock y vencimientos de lotes.

### Modified Capabilities

- Ninguna.

## Impact

Se prevé crear módulos de dominio y superficies vinculadas con `src/server/db/schema.ts`, API Elysia, notificaciones y dashboard existentes. Depende de `validar-aislamiento-multiempresa` y `asegurar-ciclo-lotes`. No hay actualmente módulo de alertas ni notificaciones implementado.
