## Why

La baja de una etiqueta puede quitarla de productos y categorías sin avisar. Una edición de producto que omite las etiquetas también borra sus asociaciones, y el selector oculta las etiquetas inactivas que ya están asignadas.

## What Changes

- Conservar las asociaciones omitidas y aplicar cambios explícitos de etiquetas de forma atómica.
- Impedir nuevas asignaciones a etiquetas inactivas. Mostrar y permitir retirar las etiquetas previamente asignadas.
- Rechazar la baja de una selección con etiquetas en uso y mantener disponible la desactivación.
- Validar el nombre y los colores de las nuevas etiquetas. Hacer que el formulario identifique el registro, anuncie errores junto a sus campos y conserve el foco al cerrar.

## Capabilities

### New Capabilities

- `etiquetas-catalogo` define la edición, asignación y eliminación de etiquetas de productos y categorías.

### Modified Capabilities

## Impact

Afecta a Configuración, Productos y Categorías. El cambio opera sobre el esquema existente y admite etiquetas antiguas con colores fuera de la paleta al editar sus demás datos.
