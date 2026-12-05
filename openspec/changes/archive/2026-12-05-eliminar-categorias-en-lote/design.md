## Context

La baja de una categoría conserva sus productos y subcategorías. PostgreSQL limpia las referencias directas a la categoría mediante las claves foráneas existentes.

## Decisions

- Reutilizar el bloqueo de jerarquía para la baja individual y en lote. Verificar el número de categorías eliminadas y revertir la transacción cuando falte alguna dentro de la empresa.
- Retirar las asociaciones de etiquetas de la selección en la misma transacción.
- Anunciar el conflicto dentro del diálogo y enfocar «Actualizar lista». Actualizar conserva la selección de las filas que siguen visibles.

## Risks / Trade-offs

- Al eliminar una categoría, sus productos quedan disponibles sin categoría y sus subcategorías conservadas pasan al nivel raíz.
