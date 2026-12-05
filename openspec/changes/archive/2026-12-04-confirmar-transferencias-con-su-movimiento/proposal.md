# Proposal

## Why

El traslado de stock crea un movimiento, pero el aviso de éxito desaparece y no indica dónde verificarlo. Si se pierde la respuesta, la persona tampoco tiene un acceso cercano al historial para comprobar si se registró.

## What Changes

- Entregar la ubicación del movimiento en la respuesta exitosa y conservar el estado `204`.
- Mostrar una confirmación con la cantidad y un enlace al movimiento cuando la persona tenga permiso de lectura.
- Conservar el borrador y ofrecer un acceso al historial filtrado cuando el resultado sea incierto.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la confirmación y consulta del traslado iniciado desde stock.

## Impact

API y hoja de transferencias de stock. El alcance excluye los cambios en la transacción de inventario, los permisos existentes y la deduplicación de nuevos envíos.
