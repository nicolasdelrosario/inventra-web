## Why

La ficha ofrece en el selector proveedores ya vinculados al producto. Si se elige uno o dos solicitudes crean el mismo vínculo, la restricción de unicidad impide duplicarlo y la API devuelve un error interno.

## What Changes

- Consultar los proveedores activos disponibles para vincular al producto de la empresa activa.
- Comunicar cuando se cargan las opciones, no hay proveedores elegibles o se puede reintentar una consulta fallida.
- Responder con un conflicto comprensible a los vínculos duplicados y actualizar las opciones de una hoja que quedó desactualizada.

## Capabilities

### New Capabilities

### Modified Capabilities

- `proveedores` define la selección y la unicidad del vínculo con un producto.

## Impact

La ficha de producto incorpora una consulta autorizada de opciones. La escritura distingue la restricción de unicidad del vínculo de otros errores de persistencia.
