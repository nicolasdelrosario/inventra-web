# Proposal

## Why

Un ajuste toma el bloqueo de stock antes que el producto, en orden opuesto a un movimiento. Los formularios también pueden mostrar cantidades anteriores o dejar que se interprete la existencia física como saldo transferible.

## What Changes

- Ordenar de forma coherente los bloqueos de demo, producto y stock.
- Consultar el saldo de la posición elegida y validar el saldo que sirvió de base a un ajuste de la interfaz.
- Mostrar el límite transferible, incluidas las reservas y los lotes elegibles, y permitir corregir errores sin perder el formulario.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` precisa concurrencia, saldo de referencia y disponibilidad en ajustes y transferencias.

## Impact

Se modifican los servicios de stock y movimientos, la lectura autorizada de un saldo y las hojas de ajuste y transferencia. Se verifica contra PostgreSQL y navegador locales. Se mantienen el esquema persistente, los permisos actuales y las reglas de valoración y asignación de lotes.
