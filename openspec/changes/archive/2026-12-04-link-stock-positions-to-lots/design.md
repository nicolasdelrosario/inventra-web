## Context

Los lotes se identifican dentro de una posición por empresa, producto, variante y almacén. Control de stock ya identifica la posición por `stockId`. Los listados y CSV de lotes comparten una consulta.

## Goals / Non-Goals

- Abrir los lotes de la posición seleccionada desde el menú de la fila.
- Conservar la separación entre empresas, los permisos de lectura y las reglas de filtrado existentes.

## Decisions

- Usar `stockId` como alcance fijo de la consulta y comprobar la coincidencia con la posición en el servidor. Combinar el alcance con cualquiera de los modos de filtro.
- Limitar el enlace de la fila a productos con seguimiento por lotes y usuarios con permiso de lectura de lotes.
- Indicar el alcance en la cabecera del listado. Mostrar los nombres y el enlace de regreso cuando la persona puede leer la posición de stock.

## Risks / Trade-offs

- La consulta conserva el alcance aunque la posición esté sin lotes. Una posición desconocida o de otra empresa produce un resultado vacío.
