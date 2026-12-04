## Context

El servicio consulta la clave bajo el bloqueo de la orden antes de validar el saldo. El formulario guarda la solicitud pendiente en la pestaña y la usa para reintentar después de una recarga.

## Goals / Non-Goals

Resolver en el formulario los conflictos definitivos por estado o saldo. El cambio excluye cambios de esquema y una gestión nueva de lotes.

## Decisions

- Usar el código HTTP `409` de `ConflictError` para una orden cerrada o una cantidad superior al saldo. Una vez enviada la orden, las partidas no se editan y el saldo solo disminuye. Una llegada tardía de la solicitud rechazada tampoco puede aplicar esas cantidades.
- Consultar antes la clave de idempotencia, de modo que una recepción confirmada siga siendo reproducible cuando se agote el saldo.
- Ante `409`, restaurar cantidades y lotes desde la solicitud pendiente, guardar el error en la página y actualizar el detalle. El siguiente envío usa una clave nueva.

## Risks / Trade-offs

Un fallo de red, de autenticación o de validación previo a comprobar el estado de la orden no aporta el mismo resultado definitivo. El formulario conserva la solicitud si se da uno de esos casos al reintentar.
