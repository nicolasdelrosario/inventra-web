## Contexto

`ciclo-lotes` exige lote explícito para productos con lotes y prohíbe la selección automática. Este documento no modifica esa regla.

## Decisiones de diseño

- Mantener el rechazo por lote no especificado hasta aprobación expresa.
- Bloquear cualquier decisión técnica hasta acordar activación, ámbitos de operaciones, FIFO/FEFO, fechas faltantes/vencidas, desempates, concurrencia y permisos.
- Si se aprueba, revisar primero la spec principal; exigir atomicidad del saldo y kardex, aislamiento tenant y autorización servidor.

## Riesgos

La selección puede consumir un lote incorrecto o competir con otras operaciones. No se propone algoritmo ni cambio de comportamiento en esta fase.
