## Why

La página de reportes indica el máximo del CSV. La descarga directa solo informa el truncamiento efectivo en el nombre del archivo y no muestra el progreso ni los errores junto a la acción.

## What Changes

- Mostrar el progreso, el resultado y los errores de exportación en la página del reporte.
- Indicar cuándo el CSV incluye solo las primeras 1.000 filas y mantener disponible la acción para reintentar un fallo.

## Capabilities

### New Capabilities

### Modified Capabilities

- `dashboard-y-reportes` describe la respuesta de la interfaz al descargar un reporte.

## Impact

La acción de exportar usa el CSV actual y sus indicadores de truncamiento. La consulta mantiene los filtros aplicados y el alcance autorizado de la empresa.
