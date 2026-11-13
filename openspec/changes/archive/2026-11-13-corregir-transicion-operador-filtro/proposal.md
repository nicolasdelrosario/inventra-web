# Proposal

## Why

Al cambiar un filtro numérico activo desde un operador escalar a «Está entre», el editor conserva un valor escalar que el servidor rechaza como rango inválido. La transición debe actualizar el valor según el operador para evitar filtros rotos sin relajar la validación de servidor.

## What Changes

- Adaptar los valores de filtros numéricos al cambiar entre operadores escalares y operadores de rango, preservando el valor existente cuando sea válido.
- Cubrir transiciones, valores vacíos, parámetros URL y rechazo backend de valores malformados.
- Fuera de alcance: cambios en persistencia, operadores fecha o reglas de validación del servidor.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `filtros-y-exportacion`: el estado de filtros debe mantener una forma de valor compatible con el operador y sus serializaciones.

## Impact

`src/components/data-table/data-table-filter-menu.tsx`, utilidades de filtros y pruebas de filtros. No cambia API ni esquema de base de datos.
