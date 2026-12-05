# Proposal

## Why

Reportes comprueba si un producto o almacén existe en consultas separadas de las que obtienen las filas. Si se elimina una referencia durante la operación, la tabla o el CSV pueden parecer resultados vacíos de un filtro válido.

## What Changes

- Cargar las referencias y las filas de cada respuesta desde la misma vista de los datos de la empresa activa.
- Validar una sola vez las referencias de una descarga. Distinguir una referencia ausente de una consulta válida sin coincidencias.
- Orientar a corregir los filtros si el CSV rechaza una selección que dejó de estar disponible mientras el reporte seguía abierto.
- Comprobar una eliminación concurrente y verificar que la siguiente solicitud reconozca la ausencia de la referencia. El alcance se limita a la lectura de la página y del CSV.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` garantiza una consulta coherente entre filtros y filas del reporte.

## Impact

Consultas de Reportes, resolución de opciones de producto, página, descarga CSV y pruebas de integración con PostgreSQL.
