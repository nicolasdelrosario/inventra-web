## Context

PostgreSQL devuelve los UUID en minúsculas. La agrupación en memoria de variantes y lotes ocurre antes de escribir, y las solicitudes de movimiento guardan una huella para identificar los reintentos.

## Goals / Non-Goals

- Comparar UUID de forma coherente en las decisiones de capacidad, asignación de lotes y recepción.
- Admitir reintentos de movimientos guardados antes del cambio y mantener los controles de permisos y empresa.

## Decisions

- Usar UUID en minúsculas antes de agrupar partidas, ordenar bloqueos y calcular la huella de nuevos movimientos. Validar la huella con los datos originales cuando la huella nueva difiera de la almacenada.
- Usar la misma identidad de partida al sumar lo recibido y buscar la referencia en la orden. Comparar la orden y sus lotes en el reintento conservando cantidades, número de partidas y clave.

## Risks / Trade-offs

- De una huella antigua se puede verificar el cuerpo original, pero no recuperar una escritura alternativa que no coincide con esa huella.
