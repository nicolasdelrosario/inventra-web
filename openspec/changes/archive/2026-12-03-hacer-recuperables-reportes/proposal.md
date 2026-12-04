## Why

Un filtro inválido o fuera de alcance deja al usuario en una página sin controles para corregirlo. Los reportes exponen nombres de columnas internos y un CSV de un reporte sin filas pierde sus encabezados.

## What Changes

- Mantener los controles de filtros accesibles después de un error y conservar los valores corregibles.
- Mostrar encabezados en español, fechas de movimientos en UTC y un estado explícito cuando no hay coincidencias.
- Conservar los encabezados y el orden del CSV cuando no haya filas.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` cubre la recuperación ante un filtro inválido y la presentación consistente del reporte y su exportación.

## Impact

El cambio abarca la página de reportes y el formato de salida para archivos CSV vacíos. Las consultas de inventario, la autorización y las columnas del CSV existente quedan fuera del alcance.
