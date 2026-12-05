# Proposal

## Why

El enlace desde el diagnóstico lleva al Kardex con filtros simples de variante y almacén. En el modo avanzado los filtros simples dejan de aplicarse y aparecen asientos de otras posiciones del producto.

## What Changes

- Abrir el historial desde el diagnóstico con un alcance de posición que se conserva al filtrar, paginar o exportar.
- Identificar el alcance en la vista y permitir volver al historial general.

## Capabilities

### Modified Capabilities

- `kardex-e-historial` mantiene el historial limitado a una posición.

## Impact

La corrección alcanza la consulta y la navegación de Kardex. Las operaciones y los datos de inventario quedan fuera del alcance.
