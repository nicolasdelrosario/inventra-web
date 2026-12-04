## Context

Una marca de tiempo representa un instante. La fecha prevista de una orden y las fechas de fabricación y vencimiento de los lotes representan días registrados.

## Decisions

- Mostrar los instantes de las tablas en `America/Lima`. Mantener las excepciones explícitas, como los reportes en UTC y los días registrados de los lotes.
- Codificar el día elegido en el formato de milisegundos existente usando la medianoche UTC de su fecha. PostgreSQL convierte ese día a los límites de Lima para filtrar instantes; los días registrados de los lotes conservan límites UTC.
- Compartir los límites inclusivos al inicio y exclusivos al fin entre filtros básicos, avanzados y exportación. Conectar los controles de fecha existentes con su columna real.
- Guardar la fecha prevista elegida a medianoche UTC y usar ese mismo día en el detalle.

## Risks / Trade-offs

- Los enlaces anteriores se interpretan usando el día UTC de la marca guardada. El formato anterior no guardaba la zona del navegador.
