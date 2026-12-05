## Why

El editor pierde el nombre del proveedor asignado cuando se desactiva. Esto dificulta confirmar qué proveedor se está sustituyendo antes de guardar el borrador.

## What Changes

- Mostrar el nombre y el estado del proveedor asignado en el selector cuando deja de estar disponible para compras.
- Señalar el campo como inválido hasta elegir un proveedor activo. Al descartar la sustitución, volver a mostrar la referencia guardada.

## Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora la identificación del proveedor inactivo en la edición de borradores.

## Impact

Detalle y formulario de órdenes de compra. Se usan el nombre guardado y las opciones activas que ya consulta la página.
