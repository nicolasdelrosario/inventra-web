## Why

Si se pierde la primera respuesta y otra recepción consume el saldo, el reintento deja el formulario bloqueado aunque el servidor ya sepa que esas cantidades no pueden entrar.

## What Changes

- Devolver `409` para una recepción que excede el saldo actual o llega cuando la orden ya está cerrada, después de comprobar si la misma solicitud ya se registró.
- Recuperar las partidas editables tras ese conflicto y actualizar el saldo visible. Si la orden ya cerró, mantener visible el motivo del rechazo.
- Conservar la clave y las partidas frente a respuestas que todavía pueden corresponder a un resultado indeterminado.
- Fuera de alcance quedan los cambios de esquema y el registro de varios lotes desde una misma partida del formulario.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `ordenes-compra` incorpora la recuperación del formulario cuando el reintento encuentra un conflicto definitivo del saldo o del estado de la orden.

## Impact

- Servicio de recepciones, cliente API y formulario del detalle de la orden.
- Criterios de aceptación. Una recepción registrada sigue devolviendo éxito con la misma clave. Un saldo agotado o reducido devuelve `409` sin crear otro movimiento. El formulario puede editar y volver a enviar con una clave nueva si quedan partidas pendientes.
