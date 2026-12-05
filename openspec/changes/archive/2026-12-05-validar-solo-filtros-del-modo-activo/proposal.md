## Why

Los enlaces de tabla pueden conservar filtros básicos y avanzados. Varios servicios construyen los criterios avanzados incluso cuando se usa el modo básico, por lo que un criterio antiguo o incompleto puede impedir cargar el listado o exportarlo.

## What Changes

- Construir y validar solo las condiciones del modo activo al consultar listados.
- Compartir ese comportamiento entre el conteo, las filas y el CSV completo a través de los mismos servicios.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` extiende el aislamiento entre modos a todos los listados con ambos controles.

## Impact

Servicios de listados y exportaciones que aplican los filtros de las tablas.
