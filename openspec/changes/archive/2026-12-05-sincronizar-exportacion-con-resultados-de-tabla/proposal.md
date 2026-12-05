## Why

Los controles pueden mostrar un filtro o una página nuevos mientras la URL o las filas todavía están cambiando. El CSV puede omitir el filtro recién editado o usar el número de página nuevo con las filas anteriores.

## What Changes

- Indicar que los resultados se están actualizando y pausar las acciones de exportación de esa tabla.
- Rehabilitar las acciones cuando el listado muestre la consulta solicitada.
- Mantener el alcance elegido en las descargas que ya comenzaron y verificar la sesión antes de entregar el archivo.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` define la sincronización de las descargas con el estado aplicado de la tabla.

## Impact

El cambio afecta los controles de exportación de las tablas paginadas. Incluye los filtros básicos y avanzados, el modo de filtro, la paginación y el orden. El contrato del servidor de exportación y la verificación de sesión se conservan.
