## Context

Las superficies de alertas actualizan las condiciones al cargar. La lectura usa una fecha de activación para detectar avisos sustituidos y la lectura colectiva aplica a todas las alertas activas.

## Decisions

- Reutilizar la reconciliación dentro de la misma transacción de lectura y bajo el bloqueo por empresa existente.
- Cuando un aviso individual ya está resuelto o sustituido, guardar la reconciliación observada y responder con el conflicto existente. La interfaz anuncia el cambio y vuelve a consultar.
- En la confirmación colectiva, identificar explícitamente el alcance de las alertas activas.

## Risks / Trade-offs

- Las lecturas ejecutan el cálculo de condiciones del tenant. Los cambios de inventario posteriores a ese cálculo aparecen en la siguiente consulta.
