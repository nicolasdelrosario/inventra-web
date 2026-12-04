## Context

La tabla carga valores personalizados de los productos de la página para abrir el formulario de edición. El CSV usa las columnas de la tabla y la ficha de producto tiene su propia consulta de valores.

## Decisions

- Usar el permiso de edición de la página para decidir si se necesitan valores personalizados y omitirlos en la consulta de exportación.
- Seleccionar el identificador de producto, la definición y los valores tipados al preparar la edición. Agrupar los resultados de esa consulta por producto en un solo recorrido.
- Reutilizar la consulta del catálogo para que la búsqueda, el orden, las etiquetas y los conteos sigan aplicándose a ambos usos.
