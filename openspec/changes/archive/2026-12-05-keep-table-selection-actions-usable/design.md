## Context

Los listados conservan los identificadores de sus filas seleccionadas al cambiar de página. Las operaciones sobre una selección usan el modelo de las filas visibles.

## Decisions

- Integrar la barra antes de las filas, con controles que saltan de línea según el ancho. La barra permanece visible junto al borde superior mientras se recorre una tabla larga.
- Compartir el contador, la limpieza y la exportación entre los listados. Cada módulo conserva su diálogo de eliminación y su comprobación de permisos.
- Usar el reinicio explícito de TanStack para limpiar todos los identificadores. El éxito de una eliminación actualiza la selección de la página donde se actuó.

## Risks / Trade-offs

- La barra ocupa espacio junto a los resultados. La navegación queda disponible debajo de las filas.
