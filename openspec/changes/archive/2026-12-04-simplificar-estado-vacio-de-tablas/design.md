## Context

Los listados ya distinguen un total cero de una página solicitada fuera de rango. La paginación también permite un total desconocido.

## Decisions

- Omitir la paginación para un total confirmado de cero. Mantener las acciones contextualizadas de búsqueda, creación y exportación según la tabla y los permisos.
- Mantener el botón de recuperación cuando hay páginas disponibles y mostrar el contador de selección cuando la selección visible tiene filas.
- Usar nombres accesibles en español para las casillas. La casilla del encabezado identifica la página actual como alcance.
- Conservar el aviso centrado en el ancho visible de la tabla, con una fila de apoyo que cubra sus columnas visibles.
