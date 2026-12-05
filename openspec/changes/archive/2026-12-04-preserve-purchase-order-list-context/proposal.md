## Why

El enlace de regreso desde una orden lleva al listado general. Quien estaba revisando resultados filtrados pierde el término, el estado y la página y debe buscarlos otra vez.

## What Changes

- Conservar el término, el estado y la página al abrir el detalle o el formulario de alta desde el listado.
- Volver a los resultados correspondientes después de revisar una orden, consultar recepciones o guardar un borrador.
- Mantener el contexto al abrir la versión guardada de un borrador en otra pestaña.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ordenes-compra` define el regreso al listado tras consultar o crear una orden.

## Impact

El cambio afecta los enlaces de la lista, el alta, el detalle y la navegación de recepciones. Los permisos, la numeración y los datos de órdenes y recepciones quedan fuera de alcance.
