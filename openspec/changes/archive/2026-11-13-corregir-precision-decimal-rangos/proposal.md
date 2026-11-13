# Proposal

## Why

La auditoría visual de filtros confirmó que un límite monetario decimal como `12.50` se muestra como `13` al cargar un rango. La diferencia hace que el valor visible no coincida con el criterio aplicado y puede llevar a editar o guardar un filtro incorrecto.

## What Changes

- Preservar precisión decimal y valores numéricos válidos en los campos de rango, incluidos los monetarios.
- Mantener rangos parciales y el contrato de validación del servidor.
- Fuera de alcance: cambiar consultas, representación de importes fuera de filtros o datos existentes.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `filtros-y-exportacion`: los límites numéricos mostrados y editados deben conservar su valor, incluida la precisión monetaria.

## Acceptance Criteria

- Un rango de costo con límite `12.50` se muestra como `12.5` o `12.50`, no como `13`, y conserva el mismo valor numérico al recargar.
- Los campos numéricos admiten decimales permitidos por el servidor y los límites vacíos siguen siendo válidos.
- Los rangos de cantidades enteras y la validación del servidor mantienen su comportamiento actual.

## Impact

- `src/components/data-table/data-table-range-filter.tsx` y sus dos puntos de uso en filtros por comandos y avanzados.
- Prueba focalizada de formato y edición numérica; sin cambios de API ni dependencias.
