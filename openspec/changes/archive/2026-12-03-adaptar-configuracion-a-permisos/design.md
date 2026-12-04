# Design

## Decisions

- Filtrar las opciones de Configuración con los permisos de las páginas accesibles y ocultar el grupo solo si no queda ninguna opción visible.
- Resolver primero el enlace hijo cuando comparte URL con su grupo. Reutilizar la búsqueda para permisos de ruta y ruta visible.
- Distinguir consulta de edición en el servidor. Presentar los datos de consulta en un bloque plano y semántico, con espacio para cadenas largas. Conservar los controles existentes en modo edición.
