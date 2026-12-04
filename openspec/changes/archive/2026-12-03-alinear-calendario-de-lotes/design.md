## Context

El formulario representa la fecha elegida como un valor ISO a medianoche UTC. La API también admite valores ISO con hora. Los consumidores deben recuperar el día UTC almacenado y compararlo con el día civil de Lima.

## Goals / Non-Goals

- Compartir el calendario entre la selección automática de lotes, el saldo y las alertas.
- Conservar los valores guardados, la atribución de cantidades e historial y los límites de autorización por empresa.

## Decisions

- Representar el día civil actual de Lima mediante la medianoche UTC de esa misma fecha para consultar el rango con la columna existente `expiration_date`.
- Usar el día UTC del vencimiento para calcular los 30 días y el orden FEFO. Usar la misma fecha en la presentación localizada.

## Risks / Trade-offs

- Una fecha histórica con una hora distinta de cero conserva el día UTC visible en el formulario. Las pruebas cubrirán el desempate FEFO entre horas distintas de un mismo día.
