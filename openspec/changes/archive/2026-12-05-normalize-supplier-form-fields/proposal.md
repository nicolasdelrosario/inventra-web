## Why

La validación de proveedores comprueba la longitud del nombre antes de recortar espacios. Esto permite guardar nombres vacíos. Los espacios al copiar un RUC, correo o teléfono también pueden provocar errores evitables. En la hoja, el primer error puede quedar fuera de la vista al guardar.

## What Changes

- Normalizar los textos antes de validar al crear y editar proveedores. Rechazar nombres vacíos y guardar los campos opcionales en blanco como ausencia de dato.
- Asociar los mensajes a sus campos y enfocar el primer campo inválido al enviar la hoja. Indicar cómo corregir los formatos de RUC, correo y teléfono.
- Mantener las acciones de la hoja a la vista al recorrer el formulario.

## Capabilities

### New Capabilities

### Modified Capabilities

- `proveedores` precisa la validación y corrección de datos en el alta y la edición.

## Impact

El esquema compartido de creación y edición cambia para el formulario y la API. Las hojas reutilizan los controles del sistema de diseño.
