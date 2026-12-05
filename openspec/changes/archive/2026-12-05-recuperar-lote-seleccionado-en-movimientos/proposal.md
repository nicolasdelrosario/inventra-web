## Why

Una consulta fallida o una lista que dejó de incluir el lote seleccionado pueden dejar el selector ambiguo. La hoja necesita identificar el estado y conservar el resto de la partida para corregirla.

## What Changes

- Mantener visible el lote seleccionado durante un fallo y ofrecer reintentar desde su campo.
- Identificar un lote que ya no figura en la posición y permitir elegir un reemplazo o, cuando corresponde, asignación automática.
- Impedir enviar un lote explícito mientras la consulta está pendiente o fallida.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la recuperación de una selección de lote en los movimientos.

## Impact

Selector de lote en las partidas de movimientos.
