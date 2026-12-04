# Proposal

## Why

Dos personas pueden abrir la misma orden y guardar desde la versión original. La última solicitud reemplaza las partidas anteriores sin aviso. También se puede registrar el envío o cancelar basándose en una versión que ya cambió.

## What Changes

- **BREAKING** Las solicitudes de edición, envío y cancelación deben incluir `expectedUpdatedAt` de la orden que se revisó. La API devolverá `409` si cambió desde entonces.
- Conservar los datos editables al detectar el conflicto y ofrecer la versión guardada en otra pestaña para compararla.
- Mantener el alcance en las operaciones sobre borradores y en la lectura del detalle que las sustenta. Las recepciones mantienen su comprobación de idempotencia.

## Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora el control de versión de los borradores.

## Impact

Servicio, API y detalle de órdenes de compra, junto con las pruebas de acceso, concurrencia y navegador.
