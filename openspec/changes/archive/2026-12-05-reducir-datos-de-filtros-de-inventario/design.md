## Context

Las filas de inventario ya contienen los datos necesarios para mostrarse. Los selectores necesitan un nombre y un identificador. El SKU distingue productos con el mismo nombre.

## Decisions

- Seleccionar esos campos en PostgreSQL dentro de la empresa activa. Ordenar las opciones por nombre y desempatar por SKU en productos y por identificador en almacenes.
- Conservar el alcance vigente de los selectores. Los productos activos se ofrecen para filtrar, y los almacenes inactivos siguen disponibles para consultar el historial.
- Mostrar nombre y SKU en la etiqueta de producto que usa la búsqueda. Persistir el identificador de cada referencia.

## Risks / Trade-offs

- Los selectores siguen cargando las opciones de la empresa, por lo que el tamaño de esa lista crece con el número de referencias.
