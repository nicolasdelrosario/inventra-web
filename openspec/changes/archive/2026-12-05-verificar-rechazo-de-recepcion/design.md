## Context

La recepción se guarda con su clave y su movimiento en una transacción. La respuesta exitosa identifica ambos. Un error HTTP aislado no indica qué intento lo produjo.

## Decisions

- Incluir `x-inventra-purchase-receipt-request` con el identificador de la orden y la clave UUID después de validar la solicitud y autorizar al usuario.
- Recuperar la edición con los valores enviados ante un `400` o `409` con ese encabezado. Volver a consultar el detalle para mostrar los saldos y los lotes vigentes.
- Si falta una confirmación, conservar las partidas y la clave en la pestaña. Mantener el foco durante el envío y anunciar el resultado junto al formulario.

## Risks / Trade-offs

- La interfaz depende de que la respuesta conserve el encabezado para confirmar un rechazo.
