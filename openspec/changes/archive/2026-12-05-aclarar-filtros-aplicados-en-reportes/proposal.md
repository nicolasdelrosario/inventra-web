# Proposal

## Why

Mientras alguien edita los filtros de un reporte, la tabla y el archivo CSV siguen usando la consulta aplicada. La vista carece de un aviso que identifique los cambios pendientes y de un resumen de los filtros que produjeron las filas visibles.

## What Changes

- Indicar cuándo el formulario contiene cambios que todavía requieren «Ver reporte».
- Mostrar junto a los resultados el producto, almacén, saldo, tipo de movimiento o rango de fechas cuando correspondan a la consulta aplicada.
- Habilitar «Limpiar filtros» también para filtros editados antes de la primera consulta. Conservar el tipo elegido y regresar a la primera página.
- Verificar la edición, el CSV y la navegación con filtros en el navegador. El alcance abarca los controles y el encabezado de resultados de Reportes.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` identifica los filtros aplicados y los cambios pendientes.

## Impact

Formulario y encabezado de resultados de Reportes y pruebas de navegador.
