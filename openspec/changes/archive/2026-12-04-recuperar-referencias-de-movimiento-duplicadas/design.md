# Design

## Context

La unicidad se aplica en `movements_reference_company_unique_idx`. El formulario ya conserva valores en mutaciones fallidas y presenta errores por campo. La API ya traduce `ConflictError` a HTTP 409.

## Decisions

- Reconocer la restricción exacta al insertar el movimiento y propagar el conflicto mediante la vía existente. PostgreSQL conserva la decisión de unicidad incluso con solicitudes concurrentes.
- Asociar el 409 del registro al valor de referencia enviado. Mostrarlo junto al campo mientras el valor esté vigente y enfocar el control para corregirlo.
