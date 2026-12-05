## Why

Control de stock y los reportes desglosados muestran el SKU del producto y el nombre de la variante. Cuando un producto tiene variantes con el mismo nombre, sus posiciones pueden resultar indistinguibles en pantalla y en el CSV.

## What Changes

- Mostrar el SKU de variante en Control de stock y permitir buscarlo con los filtros básicos y avanzados.
- Mostrar el SKU junto al nombre de la variante en los reportes de stock actual, por almacén, por categoría y movimientos.
- Incluir `variantSku` en los CSV correspondientes y mantener `productSku` o `sku` como identificador del producto.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` define la identificación y búsqueda de la variante en Control de stock.
- `dashboard-y-reportes` define la identificación de variantes en reportes y CSV.

## Impact

Se amplían las proyecciones de stock y reportes y sus CSV. Los saldos, los permisos y los filtros de reportes conservan su contrato vigente.
