## Why

La edición de un producto reenvía los campos personalizados que tenía al abrirse, incluso si la persona solo cambió otro dato. Eso puede deshacer un cambio guardado desde otra sesión. Si se elimina una definición mientras hay un borrador abierto, ese borrador también puede quedar bloqueado por un campo que ya no se muestra.

## What Changes

- Enviar solo los cambios de campos personalizados al guardar un producto.
- Tratar distintas escrituras del mismo UUID como la misma definición y rechazar entradas duplicadas en una solicitud.
- Si una definición retiró el campo del catálogo durante la edición, conservar el borrador y permitir retirar únicamente el valor afectado.

## Capabilities

### New Capabilities

### Modified Capabilities

- `campos-personalizados` amplía la edición y recuperación de los valores de producto.

## Impact

Afecta a la escritura de valores y al formulario de producto. La administración sigue permitiendo eliminar únicamente definiciones sin valores guardados. El alcance usa el esquema de base de datos existente.
