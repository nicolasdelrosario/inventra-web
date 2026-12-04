## Why

El diálogo de borrado de productos y variantes llama al servidor una vez por fila. Si una fila tiene referencias protegidas, las demás pueden eliminarse mientras el diálogo muestra un error genérico.

## What Changes

- Confirmar cada selección de productos o variantes en una sola transacción.
- Mantener el rechazo de borrado de registros referenciados y explicar cómo desactivarlos desde la edición.
- Mostrar el error en el diálogo y conservar la selección cuando se rechace el borrado.

## Capabilities

### Modified Capabilities

- `kardex-e-historial` incorpora la atomicidad y la respuesta al intentar borrar una selección de catálogo.

## Impact

El cambio abarca los servicios, las rutas y los diálogos de productos y variantes. Los endpoints individuales conservan su forma. El esquema de datos y los demás módulos quedan fuera del alcance.
