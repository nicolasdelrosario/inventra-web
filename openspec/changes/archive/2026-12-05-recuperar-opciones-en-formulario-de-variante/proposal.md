## Why

Las hojas de alta y edición de variantes muestran el mismo estado cuando el producto carece de opciones y cuando falló la consulta. En el alta se puede llegar a guardar una variante sin ver los valores configurados.

## What Changes

- Mostrar la carga y ofrecer un reintento explícito si falla la consulta.
- Conservar los campos editados y bloquear el envío hasta resolver la consulta, incluso con el teclado.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incluye el manejo de la consulta de opciones en el formulario manual de variantes.

## Impact

Formulario compartido y botones de guardado de las hojas de alta y edición.
