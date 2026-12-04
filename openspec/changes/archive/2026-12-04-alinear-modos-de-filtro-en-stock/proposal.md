# Proposal

## Why

El listado de stock combina filtros básicos y avanzados aunque la interfaz solo muestre uno de los dos grupos. Al cambiar de modo, un filtro oculto puede excluir posiciones de la tabla y del CSV.

## What Changes

- Aplicar los filtros del modo activo a las filas, al conteo de páginas y a la exportación completa de stock.
- Conservar los valores del otro modo para recuperarlos al volver y mantener el alcance por empresa y por posición de stock en todos los modos.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` incorpora la aplicación de filtros según el modo activo del listado de stock.

## Impact

El cambio se limita a la consulta paginada y a la exportación de stock. Se verifica con filtros incompatibles entre modos, un tamaño de página de una fila y un enlace a una posición concreta.
