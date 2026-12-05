## MODIFIED Requirements

### Requirement: Recepciones parciales y completas
El sistema SHALL acumular recepciones por partida sin permitir que la cantidad recibida acumulada exceda la ordenada. Cada recepción SHALL incluir una clave de idempotencia estable y un registro persistente de sus partidas. Una recepción aceptada SHALL generar una única operación de entrada de inventario, manteniendo coherencia de stock, lotes y kardex.

#### Scenario: Recepción parcial
- **WHEN** se registra una cantidad positiva inferior a la cantidad pendiente
- **THEN** el sistema SHALL actualizar el acumulado y el estado a `partial` sin exceder lo ordenado

#### Scenario: Recepción completa
- **WHEN** las recepciones acumuladas completan todas las partidas
- **THEN** el sistema SHALL marcar la orden `received` y reflejar una sola entrada por cantidad recibida en stock, lotes y kardex

#### Scenario: Sobre-recepción
- **WHEN** la recepción propuesta haría que una partida supere su cantidad ordenada
- **THEN** el sistema SHALL rechazarla sin modificar la orden ni el inventario

#### Scenario: Reintento concurrente de recepción
- **WHEN** se reintenta o compite concurrentemente el mismo registro de recepción
- **THEN** el sistema SHALL aplicar como máximo una vez el incremento de recibido y su operación de inventario

#### Scenario: Reintento con la misma clave y contenido
- **WHEN** se repite una recepción con la misma clave de idempotencia y el mismo contenido
- **THEN** el sistema SHALL devolver el resultado previamente registrado sin volver a incrementar cantidades ni inventario

#### Scenario: Reutilizar clave con contenido distinto
- **WHEN** se presenta una clave de idempotencia ya registrada con otra orden, partidas o cantidades diferentes
- **THEN** el sistema SHALL devolver `409` con código `PURCHASE_RECEIPT_KEY_REUSED` sin modificar la recepción ni el inventario

#### Scenario: Fracciones de recepción con distintas escrituras de un UUID

- **WHEN** dos fracciones indican la misma partida mediante UUID en mayúsculas y en minúsculas
- **THEN** el servidor sumará ambas cantidades para verificar el pendiente y registrará el total en esa partida si cabe

#### Scenario: Reintentar una recepción con otra escritura de los UUID

- **WHEN** una recepción confirmada se reenvía con la misma clave y los mismos datos, y solo varía la escritura de los UUID de la orden, las partidas o los lotes
- **THEN** el servidor devolverá la recepción guardada y el mismo movimiento sin duplicar cantidades
