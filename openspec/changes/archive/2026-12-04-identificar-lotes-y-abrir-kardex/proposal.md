# Proposal

## Why

La lista de lotes puede mostrar dos filas indistinguibles cuando una posición comparte número de lote entre variantes. Abrir el historial desde esa fila requiere localizar el lote manualmente y el filtro actual de Kardex se pierde en los modos de filtros avanzados.

## What Changes

- Mostrar variante y SKU en la lista de lotes, incluirlos en su CSV y admitir ordenar por el nombre de la variante.
- Ofrecer una acción desde cada fila para abrir su Kardex si el rol cuenta con permiso de lectura del historial.
- Mantener el filtro por identificador de lote al cambiar de modo de filtros o exportar. Indicar que la vista está filtrada y permitir volver al Kardex general.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` incorpora la identificación de variantes en la lista y el acceso al historial por fila.
- `kardex-e-historial` incorpora un filtro persistente por lote autorizado.

## Impact

Lista y CSV de lotes, navegación, consulta y CSV de Kardex. Quedan fuera del alcance los cambios de permisos y la modificación de lotes, movimientos o existencias.
