# Proposal

## Why

Un ajuste de reservas puede reducir o ampliar la disponibilidad sin cambiar la cantidad física. Esas modificaciones quedan fuera de la bitácora porque el movimiento y el kardex solo registran cambios de cantidad física.

## What Changes

- Registrar actor, posición y los valores anterior y posterior cuando cambia la cantidad reservada, dentro de la transacción de ajuste.
- Mostrar el cambio en la bitácora y permitir abrir la posición autorizada de stock.
- Ampliar la restricción de entidades de auditoría con una migración que conserva todos los eventos existentes.

## Capabilities

### Modified Capabilities

- `auditoria-cambios` incorpora los ajustes de reserva como cambios trazables de una posición de stock.

## Impact

Servicio de stock, bitácora y restricción de la tabla de auditoría. Se conservan los permisos existentes, las reglas de reserva, la trazabilidad del movimiento físico y la retención de todos los eventos.
