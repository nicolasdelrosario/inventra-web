# Proposal

## Why

Las bajas colectivas de opciones y vínculos con proveedores se ejecutan por fila. Un conflicto puede dejar una parte de la selección eliminada. El diálogo de vínculos también puede anunciar éxito después de un rechazo de la API.

## What Changes

- Procesar en una sola transacción la eliminación de opciones o vínculos seleccionados. Verificar rechazo completo ante referencias ajenas, ausentes o protegidas.
- Mantener los permisos vigentes y las rutas de baja de una fila. Coordinar la baja de opciones con escrituras concurrentes de variantes.
- Reutilizar el diálogo de selección con errores visibles. Para proveedores, identificar que se desvincula la relación con el producto.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la eliminación atómica de selecciones de opciones y vínculos con proveedores.

## Impact

Servicios, rutas y diálogos de opciones y proveedores de productos. Verificación de PostgreSQL y navegador.
