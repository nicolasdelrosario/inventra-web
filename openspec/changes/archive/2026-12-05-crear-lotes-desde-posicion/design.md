## Context

La hoja de alta ya admite una posición fija en movimientos y recepciones. La página de lotes ya consulta la posición desde el servidor para mostrar el alcance de la tabla.

## Decisions

- Reutilizar la posición de stock de la empresa activa y consultar si usa lotes dentro de la misma lectura. Mostrar la variante con su SKU en la hoja.
- Reutilizar la hoja de alta y su endpoint. La barra recibe la posición fija cuando es visible y válida para el alta. Los permisos de lectura de stock y de creación de lotes se comprueban por separado.
- Mantener el enlace al listado general para cambiar de posición y actualizar la tabla dentro del alcance actual después de crear.
