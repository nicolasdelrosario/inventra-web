# Proposal

## Why

Una hoja de variante abierta puede guardar precios y opciones anteriores después de que otra sesión actualice la variante. Esto incluye precios compartidos que se guardaron desde la ficha del producto simple.

## What Changes

- Guardar desde la hoja de variante con la revisión que se estaba editando. Cualquier escritura de catálogo sobre la variante, incluida la sincronización de Estándar, debe invalidar formularios anteriores.
- Conservar el borrador cuando haya conflicto y ofrecer revisar la sección de variantes en otra pestaña, con foco visible en la recuperación si el teclado estaba en «Guardar».
- Verificar que el rechazo no cambie los datos ni las opciones vigentes, que los clientes anteriores puedan guardar y que una hoja abierta con la revisión actual pueda aplicar cambios.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario`: proteger los datos de catálogo de una variante frente a guardados desactualizados.

## Impact

Actualiza el contrato opcional de edición de variantes, la sincronización con Estándar y las hojas de catálogo. La gestión de existencias, lotes y Kardex queda fuera del alcance.
