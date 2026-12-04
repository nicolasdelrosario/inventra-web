# Proposal

## Why

«Limpiar filtros» actualiza la URL y los resultados del reporte. Las selecciones previas pueden seguir visibles en los controles, lo que lleva a interpretar o exportar un conjunto de filas distinto del que el usuario espera.

## What Changes

- Restaurar los controles del reporte desde la URL al navegar entre consultas.
- Limpiar producto, almacén y fechas junto con la consulta y la descarga, conservando el tipo de reporte activo.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` incorpora la sincronización de los controles con la consulta al limpiar los filtros.

## Impact

El cambio se limita al estado de los formularios de Reportes. Se verifica limpiando filtros de stock y fechas de movimientos y comprobando las filas y el CSV resultantes.
