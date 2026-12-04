# Proposal

## Why

La vista de Productos vuelve a consultar el listado completo para escribir sus resultados en consola. Dos formularios también registran datos de operaciones y variantes durante el uso normal.

## What Changes

- Usar en Productos la consulta que ya alimenta la tabla y retirar la consulta de depuración.
- Retirar los registros de depuración de creación de movimiento y ajuste de stock.

## Impact

Rendimiento y registros técnicos. Se conservan filtros, permisos, formularios, mutaciones y auditoría de inventario.
