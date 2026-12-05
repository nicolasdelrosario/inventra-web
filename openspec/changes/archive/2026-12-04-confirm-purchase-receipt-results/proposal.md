## Why

Un cambio de sesión puede interrumpir el reintento antes de comprobar si una recepción se guardó. La interfaz descarta la clave en ese caso y puede mostrar una confirmación aunque la respuesta no identifique ninguna recepción.

## What Changes

- Conservar la recepción pendiente ante un cambio de sesión o una respuesta que no identifica la recepción solicitada.
- Informar como conflicto definitivo la reutilización de una clave con otros datos.
- Anunciar la confirmación y enlazar el movimiento que devuelve la API cuando la persona está autorizada para consultarlo.
- El alcance incluye el registro y el reintento de recepciones. El envío y la cancelación de órdenes siguen sus flujos vigentes.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ordenes-compra` precisa qué respuestas permiten confirmar o descartar una recepción pendiente.

## Impact

Afecta la API y el detalle de órdenes de compra. Una clave usada con otros datos devuelve `409` con un código específico. El código y el cuerpo de éxito conservan su contrato.
