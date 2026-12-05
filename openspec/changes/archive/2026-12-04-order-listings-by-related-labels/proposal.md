## Why

Al ordenar por categoría, unidad, almacén o responsable, varios listados comparan los identificadores internos en lugar de los nombres que muestran. El archivo con todos los resultados usa ese mismo orden y puede parecer desordenado.

## What Changes

- Ordenar Productos por los nombres de Categoría y Unidad.
- Ordenar Movimientos por los nombres de Origen y Destino y el nombre mostrado de Responsable.
- Ordenar Almacenes por el nombre mostrado de Responsable.
- Usar el mismo orden en el listado paginado y en la exportación.

## Capabilities

### New Capabilities

### Modified Capabilities

- `filtros-y-exportacion` define el orden de las columnas relacionadas de los tres listados.

## Impact

El cambio afecta a las consultas de Productos, Movimientos y Almacenes. Las columnas y el formato CSV, los filtros, los permisos y los datos almacenados quedan fuera de alcance.
