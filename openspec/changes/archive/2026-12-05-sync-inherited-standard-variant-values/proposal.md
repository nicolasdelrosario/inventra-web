## Why

Un producto simple puede mostrar un SKU y precios actualizados en su ficha y conservar el SKU y los importes anteriores en «Estándar». Compras e inventario consultan la variante y muestran valores distintos a los que la persona acaba de guardar.

## What Changes

- Actualizar el SKU y los precios compartidos con la única variante «Estándar» sin opciones de un producto simple.
- Conservar los valores diferentes que ya tenga la variante y mostrar en el formulario cómo editarlos.
- Confirmar el producto, la variante y su auditoría en la misma transacción.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` define cómo se actualizan los campos compartidos con la variante estándar.

## Impact

Edición de productos, consultas de variantes y formulario del catálogo. El esquema de datos, las transiciones del modo de variantes y los importes de operaciones registradas quedan fuera del alcance.
