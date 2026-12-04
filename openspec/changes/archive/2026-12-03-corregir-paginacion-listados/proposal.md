# Proposal

## Why

Los listados aceptan parámetros de paginación que pueden producir errores de consulta. Al filtrar desde una página avanzada también pueden mostrar un listado vacío aunque existan coincidencias.

## What Changes

- Validar y acotar la paginación con las mismas reglas en cliente y servidor.
- Volver a la primera página al cambiar filtros u orden y mantener los controles sincronizados con la URL.
- Mantener estable el orden de registros con el mismo valor de ordenación al recorrer varias páginas.
- Ofrecer una salida directa desde una página fuera de rango y conservar el alcance completo de exportación.

## Capabilities

### New Capabilities

### Modified Capabilities

- `filtros-y-exportacion` añade paginación válida, navegación al cambiar filtros y recuperación de páginas fuera de rango.

## Impact

Listados operativos y de configuración que usan la tabla compartida, incluido detalle de productos y movimientos. Se conserva el contrato de exportación de hasta 1000 resultados filtrados. La paginación por cursor y los informes especializados mantienen sus propios contratos.
