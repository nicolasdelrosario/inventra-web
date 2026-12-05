# Proposal

## Why

El detalle puede anunciar que una orden se envió o canceló con una respuesta exitosa que no confirma la transición solicitada. Si el estado visible sigue en borrador, la persona recibe información contradictoria.

## What Changes

- Confirmar el envío o la cancelación con una respuesta que identifique la orden, la acción y la revisión enviada.
- Ante una respuesta indeterminada, actualizar el detalle y ofrecer un aviso accesible mientras siga en borrador.
- Verificar el flujo real y las respuestas incompletas con Playwright.

## Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora un criterio comprobable para confirmar el envío y la cancelación.

## Impact

El cambio alcanza las rutas de transición y las acciones del detalle. Se mantienen sus estados HTTP, cuerpos, permisos y control de concurrencia. Las recepciones, la persistencia y las existencias quedan fuera del alcance.
