## Why

Eliminar una unidad de medida deja sin unidad a los productos que la usan. La selección múltiple se ejecuta en solicitudes separadas y puede eliminar solo una parte. El servidor también admite asignaciones nuevas a unidades inactivas y permite guardar nombres o abreviaciones compuestos solo por espacios.

## What Changes

- Impedir la baja de unidades asignadas y procesar la selección completa en una transacción.
- Reservar las nuevas asignaciones a unidades activas y mostrar la unidad anterior cuando se edite un producto.
- Validar los datos de la unidad y adaptar su edición al patrón de teclado y móvil del catálogo.

## Capabilities

### Modified Capabilities

- `operaciones-inventario`: conservación de las unidades de medida asignadas a productos.

## Impact

Servicios y formularios de unidades y productos, diálogo de baja, API de selección múltiple y pruebas de integridad.
