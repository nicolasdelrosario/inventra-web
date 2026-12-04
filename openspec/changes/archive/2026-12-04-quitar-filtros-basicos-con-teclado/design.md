## Context

El filtro de fecha ya emplea botones paralelos y conserva el foco al limpiar. Los filtros de selección y rango necesitan el mismo comportamiento.

## Decisions

- Reutilizar el patrón del filtro de fecha para los tres activadores básicos. El botón de limpieza será un hermano del activador del panel y conservará el tamaño compacto y el nombre accesible por filtro.
- Devolver el foco al activador antes de que el botón de limpieza desaparezca. El valor seguirá actualizándose mediante la API de filtros de la tabla, que sincroniza la consulta, la página y la URL.
- Acortar visualmente la vista previa del valor si el ancho disponible es insuficiente. Conservar el nombre del filtro y el botón de limpieza. Los campos del panel de rango muestran los límites completos.
