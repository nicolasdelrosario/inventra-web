# Proposal

## Why

La campana no indica si hay alertas pendientes. Cuando se acumulan, confirmar la lectura exige una acción por cada alerta.

## What Changes

- Mostrar en la campana el número personal de alertas activas sin leer. Verificar que se actualice al abrir una superficie que reconcilia alertas y al marcar una lectura.
- Permitir marcar todas las alertas activas como leídas desde Notificaciones. Verificar que el resultado sea idempotente y personal.
- Mantener fuera del alcance los canales de entrega externos y la actualización en tiempo real entre sesiones.

## Capabilities

### Modified Capabilities

- `alertas-inventario` incorpora el contador personal y la lectura en conjunto.

## Impact

Cabecera protegida, vistas de alertas y notificaciones, API de alertas y pruebas de integración con PostgreSQL.
