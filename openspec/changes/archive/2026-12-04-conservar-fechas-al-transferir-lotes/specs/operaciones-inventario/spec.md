## ADDED Requirements

### Requirement: Contexto del conflicto en el registro de movimientos

La hoja de movimientos SHALL mostrar los conflictos de operación junto a los controles de envío, y asociar al campo «Número de referencia» únicamente el conflicto identificado por el servidor como duplicado de referencia.

#### Scenario: Transferencia rechazada por fechas distintas de lote
- **WHEN** el registro de una transferencia devuelve conflicto por fechas de lote
- **THEN** la hoja SHALL anunciar el motivo, conservar almacenes, lotes, cantidades y referencia del borrador, y permitir reintentar
