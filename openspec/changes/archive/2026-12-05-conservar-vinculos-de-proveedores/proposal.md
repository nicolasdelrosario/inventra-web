## Why

El selector de un producto solo ofrece proveedores activos, pero el servicio acepta proveedores desactivados en altas y reasignaciones. Además, al editar condiciones comerciales se reenvía el proveedor que estaba asociado cuando se abrió la hoja, lo que puede deshacer una reasignación guardada desde otra sesión.

## What Changes

- Exigir un proveedor activo para altas y reasignaciones. Mantener disponibles las condiciones de un vínculo anterior cuando se desactiva su proveedor.
- Permitir que la edición de condiciones omita el identificador del proveedor y conserve el vínculo vigente. Mostrar el estado del proveedor en la ficha del producto.
- Identificar al proveedor en su hoja de edición y devolver el foco a la fila al cerrarla. Mantener disponible la tabla para el puntero después de cerrar.

## Capabilities

### New Capabilities

### Modified Capabilities

- `proveedores` cubre la disponibilidad y la edición de vínculos existentes.

## Impact

Afecta al servicio de proveedores de productos, su tabla y el listado de proveedores. El alcance comprende la disponibilidad para nuevas relaciones y la conservación del historial de las existentes.
