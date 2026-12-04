## Why

Los CSV de página y de resultados filtrados pueden descargarse con el mismo nombre aunque contengan cantidades distintas de filas. El enlace de reportes también puede pedir el CSV al cargar la página y volver a solicitarlo al descargarlo.

## What Changes

- Identificar en los nombres de los CSV de listados la página, la selección visible o el conjunto de resultados, e indicar el límite cuando haya truncamiento.
- Iniciar la descarga de reportes al activar su enlace, mediante una solicitud de archivo con los filtros aplicados.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` identifica el alcance y el truncamiento en el nombre del CSV.
- `dashboard-y-reportes` descarga el CSV al activar el enlace de exportación.

## Impact

El cambio afecta los controles de exportación de listados, los nombres de sus archivos y el enlace de descarga de reportes.
