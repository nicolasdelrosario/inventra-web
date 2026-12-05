## Why

La página de reportes envía el tipo y los filtros con dos formularios distintos. «Aplicar filtros» usa el tipo que estaba abierto y «Ver reporte» descarta el almacén, incluso cuando el tipo nuevo permite filtrarlo.

## What Changes

- Reunir el tipo y sus filtros en un formulario con una acción «Ver reporte».
- Mostrar los campos aplicables en cuanto se elija un tipo. Conservar los filtros editados que el tipo admite y omitir los demás al consultar.
- Mantener el tipo seleccionado al limpiar los filtros y usar la consulta aplicada para la descarga.

## Capabilities

### New Capabilities

### Modified Capabilities

- `dashboard-y-reportes` define cómo aplicar y restablecer el tipo y sus filtros.

## Impact

El cambio afecta al formulario de reportes y su verificación. Las consultas, los permisos, los datos de inventario y las columnas CSV quedan fuera de alcance.
