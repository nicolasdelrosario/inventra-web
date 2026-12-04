## Why

Inventario y compras requieren una variante existente. Un producto creado sin variantes comerciales queda fuera de esos recorridos hasta que alguien abre la ficha y registra manualmente una variante.

## What Changes

- Crear una variante activa «Estándar» al dar de alta un producto sin variantes comerciales, con su SKU y sus precios iniciales.
- Mantener producto, variante y auditoría en una transacción. Si el SKU ya pertenece a una variante de la empresa, informar el conflicto y conservar el formulario editable.
- Explicar el resultado en el alta, ofrecer acceso a la ficha y orientar desde la hoja de movimientos cuando un producto existente carece de variantes activas.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` documenta la creación de la referencia estándar y su uso en inventario.

## Impact

El alcance abarca el alta de productos y la recuperación de la selección de variantes en movimientos. Quedan fuera la actualización masiva de productos existentes y la sincronización posterior de precios o SKU entre registros del catálogo.
