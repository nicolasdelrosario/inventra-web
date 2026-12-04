## Why

En el detalle de una orden, un clic registra el envío o cancela el borrador y cierra su edición. El texto «Enviar al proveedor» también sugiere una comunicación externa que el servicio no realiza.

## What Changes

- Pedir confirmación para registrar un envío ya realizado y para cancelar un borrador, explicando el efecto de cada acción.
- Permitir volver al borrador mediante el botón secundario o Escape sin cambiar su estado. Durante la solicitud, impedir otra transición de estado.
- Verificar en 320 px que se pueden revisar y confirmar ambas acciones y que el detalle presenta el estado devuelto por el servidor.

## Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora la confirmación explícita de transiciones que cierran la edición de un borrador.

## Impact

El alcance abarca las acciones del detalle de la orden. Quedan fuera las comunicaciones externas, los cambios de API y permisos, y el registro de recepciones.
