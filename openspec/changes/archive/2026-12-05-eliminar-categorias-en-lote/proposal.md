## Why

El diálogo de categorías envía una solicitud por fila. Si una categoría ya no existe, muestra un error aunque haya eliminado otras categorías de la misma selección.

## What Changes

- Eliminar la selección completa en una sola transacción autorizada.
- Si una categoría ya no está disponible, conservar las demás y ofrecer actualizar la lista para revisar la selección.
- Explicar qué sucede con los productos y las subcategorías vinculados. Retirar las asociaciones de etiquetas de las categorías eliminadas.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` define la baja atómica de categorías y la recuperación de una selección desactualizada.

## Impact

Se añade una operación de baja en lote de categorías. La baja individual conserva su contrato. La interfaz reutiliza el diálogo adaptable de selección.
