## Why

Al crear un producto, los controles de campos personalizados pueden volver a sus valores iniciales mientras se escribe. El formulario también puede intentar guardar un número incompleto y conservar valores editados incluso después de cancelar.

## What Changes

- Vincular los campos personalizados al estado reactivo de los formularios de creación y edición.
- Mostrar errores junto a los campos inválidos y detener el guardado hasta corregirlos.
- Descartar los cambios del formulario al cancelar y cargar los valores guardados al editar un producto.

## Capabilities

### Modified Capabilities

- `campos-personalizados` especifica cómo se editan, validan y descartan los valores de estos campos en el formulario de producto.

## Impact

Se actualizan los formularios de producto y sus controles compartidos para valores personalizados. Las definiciones y los valores guardados conservan su representación actual.
