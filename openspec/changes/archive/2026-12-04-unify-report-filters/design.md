## Context

Los controles de tipo y filtros describen una sola consulta. Los reportes de movimientos admiten fechas UTC y el stock bajo usa el mínimo global por producto.

## Goals / Non-Goals

- Aplicar el tipo y todos sus filtros en un paso, con las mismas reglas de validación del servidor.
- Mantener los valores editados al explorar los tipos antes de consultar.
- Conservar las URL de consulta, los permisos y la exportación existentes.

## Decisions

- Dejar que el formulario GET use la navegación del navegador. El componente actualiza sus campos con el tipo elegido y deshabilita los que no aplican para omitirlos del envío.
- Presentar primero el tipo, producto y almacén y mostrar las fechas debajo cuando correspondan. Mantener el selector de productos de búsqueda diferida.
- Restablecer los filtros con un enlace al tipo elegido. Los resultados y el CSV usan los parámetros validados que ya se aplicaron.

## Risks / Trade-offs

- La actualización inmediata de campos requiere hidratación. La validación en el servidor sigue siendo la autoridad para los parámetros recibidos.
