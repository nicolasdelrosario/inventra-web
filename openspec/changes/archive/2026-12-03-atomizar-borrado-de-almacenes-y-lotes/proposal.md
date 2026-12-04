## Why

Los lotes y almacenes seleccionados se eliminan con peticiones separadas. Un conflicto puede dejar una selección parcialmente eliminada y un aviso temporal que no ayuda a recuperarla.

## What Changes

- Borrar cada selección de lotes o almacenes en una transacción que conserve toda la selección al encontrar un conflicto.
- Mantener las comprobaciones de saldo, historial y pertenencia a la empresa.
- Usar el mismo diálogo de confirmación y error para productos, variantes, almacenes y lotes.

## Capabilities

### Modified Capabilities

- `kardex-e-historial` extiende el borrado atómico de selecciones a lotes y almacenes.

## Impact

El cambio abarca las rutas y los servicios de lotes y almacenes y los cuatro diálogos de inventario. Los endpoints individuales, los permisos y el esquema conservan sus contratos.
