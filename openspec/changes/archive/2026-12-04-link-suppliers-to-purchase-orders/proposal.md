## Why

Una orden enlaza a la ficha de su proveedor. Desde la ficha, consultar las demás órdenes requiere volver al listado general y buscar por nombre, lo que puede mezclar proveedores homónimos.

## What Changes

- Ofrecer «Ver órdenes de compra» en la ficha a quien tiene permiso de lectura de órdenes.
- Consultar únicamente las órdenes del proveedor seleccionado por su identificador en la empresa activa.
- Mantener ese alcance al filtrar, paginar y volver desde el detalle. Mostrar el proveedor y una acción para volver al listado general.

## Capabilities

### New Capabilities

### Modified Capabilities

- `proveedores` define el acceso al historial de compras desde la ficha.
- `ordenes-compra` define la consulta por un proveedor exacto.

## Impact

El cambio afecta a la ficha del proveedor y a la navegación y consulta paginada de órdenes. La creación y recepción de compras conservan sus reglas vigentes.
