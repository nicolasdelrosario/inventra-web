# Design

## Decisiones

- Mostrar el nombre y SKU juntos en una sola columna y reutilizar el mismo valor para ordenar y exportar. En pantallas estrechas, mostrar también el SKU debajo del número de lote. Resolver empates por identificador antes de paginar.
- Añadir «Ver en Kardex» al menú de la fila con el permiso de lectura existente. Enviar el identificador exacto en el parámetro `lotId` y ofrecer una salida visible de la vista filtrada.
- Validar `lotId` al construir la consulta. Aplicar el lote y su posición en el ámbito común de la empresa antes de adjuntar filtros básicos o avanzados. Usar el mismo ámbito para filas, paginación y exportación.
