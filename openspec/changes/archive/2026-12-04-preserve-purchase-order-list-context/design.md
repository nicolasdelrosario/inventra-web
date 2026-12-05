## Context

El listado ya representa sus controles con `q`, `status` y `page`. El historial de entregas usa `recepciones` para su propia página.

## Goals / Non-Goals

- Mantener compartible y verificable el contexto del listado.
- Conservar la apertura directa de órdenes sin contexto y las reglas de autorización vigentes.

## Decisions

- Leer y serializar los parámetros conocidos con el mismo contrato que usa el listado. Construir siempre enlaces a rutas del módulo.
- Propagar los parámetros del listado por el detalle y el alta. Reservar `recepciones` para los enlaces dentro del historial.
- En el regreso a un listado con contexto, llevar la vista a los resultados y mantener disponible la recuperación si esa página se quedó sin filas.

## Risks / Trade-offs

- El regreso refleja las coincidencias vigentes en la consulta. Una página puede quedar vacía si el estado de una orden cambió.
