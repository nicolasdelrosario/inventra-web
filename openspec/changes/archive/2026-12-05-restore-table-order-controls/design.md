## Context

La tabla resuelve identificadores mediante un ID explícito, una clave de acceso o un encabezado textual. La lectura del orden en la interfaz solo consideraba IDs explícitos. La fila seleccionada también usaba un valor de estado distinto al que reconoce el estilo compartido.

## Goals / Non-Goals

- Restaurar desde la URL los criterios válidos que usa la tabla.
- Identificar visualmente la fila seleccionada y seguir usando la casilla y el contador.

## Decisions

- Resolver una vez los identificadores de las columnas de datos y compartirlos entre la lectura de orden y la asociación de filtros básicos. Aplicar la prioridad y normalización de claves que usa TanStack Table.
- Usar el estado de selección que ya lee el componente de fila para aplicar el resaltado existente.

## Risks / Trade-offs

- Una columna ausente en la vista sigue sin aceptarse como criterio del control. El servidor conserva sus propias comprobaciones de columnas y permisos.
