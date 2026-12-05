## Why

El CSV de Kardex identifica el producto y el almacén, pero omite el SKU de variante. Cuando un producto tiene varias variantes, el archivo pierde una parte de la clave que da sentido a la secuencia y al saldo de cada fila.

## What Changes

- Mostrar el SKU de variante junto al producto en Kardex e incluirlo en los CSV.
- Permitir buscar por SKU en filtros básicos y avanzados y aplicar la misma condición en la exportación completa.
- Mantener la separación por empresa y los ámbitos de producto, lote y movimiento.
- Ajustar el aviso común de exportación al número de filas descargadas.
- El alcance es el listado y CSV de Kardex y el aviso compartido de exportación.

## Capabilities

### New Capabilities

### Modified Capabilities

- `kardex-e-historial` incorpora la identificación y búsqueda de variantes en Kardex y sus exportaciones.
- `filtros-y-exportacion` precisa el aviso al descargar los resultados filtrados.

## Impact

Afecta la consulta paginada de Kardex, su tabla y su proyección CSV. El CSV agrega el campo `variantSku`. Los importes y secuencias se siguen obteniendo de cada asiento.
