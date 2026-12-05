## Context

Kardex tiene una secuencia por producto, variante y almacén. La consulta ya valida que la variante y el producto relacionados pertenezcan al contexto autorizado. La tabla muestra el nombre de variante dentro de la celda de producto.

## Goals / Non-Goals

- Identificar cada variante por su SKU en la consulta y en el CSV.
- Consultar la misma coincidencia en la página, la paginación y la exportación completa.
- Mantener la representación exacta de los importes de Kardex.

## Decisions

- Proyectar el SKU desde la relación de variante acotada al producto y empresa. Las relaciones históricas indisponibles aparecen sin SKU.
- Mostrar una columna de SKU de variante junto al producto. El nombre de variante aparece en esa columna.
- Usar búsqueda textual por SKU con coincidencia literal en los operadores de contiene. El servidor aplica el filtro dentro de los ámbitos existentes.

## Risks / Trade-offs

- Las hojas que importan por posición reciben una columna de SKU entre producto y almacén.
