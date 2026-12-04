## Why

Las tablas vacías anuncian «Página 0 de 0», mantienen el selector de tamaño y muestran un contador de selección sin filas. En móvil esos controles ocupan espacio debajo del aviso de resultados vacíos.

## What Changes

- Dejar el aviso de resultados vacíos junto a los filtros y acciones disponibles, y omitir el pie de paginación cuando el total confirmado es cero.
- Mostrar el contador únicamente al seleccionar filas y ajustar el estado vacío a las columnas visibles.
- Unificar los nombres accesibles de las casillas y nombrar el alcance de la selección de página.
- Conservar el acceso directo a la última página cuando el enlace solicitado queda fuera de rango.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion`: estado vacío, selección y recuperación de páginas de tablas.

## Impact

El alcance es la presentación del componente de tabla compartido. Se acepta el cambio cuando un filtro sin coincidencias muestra su aviso accesible, cuando el pie reaparece tras recuperar resultados y cuando la acción de recuperar una página conserva los filtros activos.
