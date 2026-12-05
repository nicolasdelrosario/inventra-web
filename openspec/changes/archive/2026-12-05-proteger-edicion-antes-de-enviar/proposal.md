## Why

El detalle permite registrar el envío o cancelar un borrador mientras el editor muestra cambios que aún no se guardaron. La transición cierra la edición y se aplica a la versión anterior.

## What Changes

- Pedir que se guarden o descarten los cambios antes de enviar o cancelar el borrador.
- Mostrar cuándo hay cambios pendientes. Descartarlos carga el borrador guardado y devuelve el foco al editor.
- Mantener la edición y las transiciones coordinadas mientras se guarda o cambia el estado.

## Capabilities

### Modified Capabilities

- `ordenes-compra` protege el contenido visible antes de cambiar el estado del borrador.

## Impact

Cambia el detalle editable de la orden. Las transiciones siguen usando la revisión de la versión consultada y la autorización del servidor.
