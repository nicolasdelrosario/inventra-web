# Proposal

## Why

Cuando falla la consulta de variantes de un movimiento, el selector queda deshabilitado y el reintento externo puede perder el foco. En los selectores compartidos también puede faltar un estado de carga al reintentar una consulta con datos anteriores.

## What Changes

- Permitir recuperar las variantes desde el selector sin perder la partida ni el texto de búsqueda.
- Indicar la búsqueda en curso y devolver el foco al buscador al reintentar.
- Mantener visible el estado al comprobar de nuevo el producto elegido en un movimiento.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` define cómo recuperar consultas de catálogo en sus formularios.

## Impact

Selector de catálogo y formulario de movimientos. Los servicios mantienen la elegibilidad de productos y variantes, el alcance por empresa y las reglas de existencias.
