## Context

Los controles de tabla se actualizan al editar la consulta. Los cambios de texto se agrupan antes de actualizarlos en la URL y los resultados llegan después en una navegación del servidor.

## Decisions

- Asociar el estado de espera a la consulta de una tabla, desde que se encola el cambio hasta que concluye su navegación.
- Mostrar «Actualizando resultados…» en el control de exportación y bloquear los inicios desde el menú y la barra de selección durante ese intervalo.
- Conservar el foco de los controles y la captura del alcance de los archivos iniciados antes de cambiar la consulta. Mantener independientes las tablas de la ficha de producto.
