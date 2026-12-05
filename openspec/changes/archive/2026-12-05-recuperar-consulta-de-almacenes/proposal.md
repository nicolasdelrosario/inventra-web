# Proposal

## Why

Los selectores de almacenes de los formularios de inventario se abren vacíos mientras carga la consulta, si falla o si la empresa no tiene almacenes. Un fallo temporal deja a la persona sin forma de recuperar las opciones desde el borrador.

## What Changes

- Distinguir carga, error y ausencia de almacenes en Movimientos, Ajustar stock, Transferir stock y Nuevo lote.
- Ofrecer un reintento en el mismo formulario y verificar que conserva las selecciones y los datos ya ingresados.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la recuperación de la consulta de almacenes en los formularios.

## Impact

El alcance comprende los formularios que permiten elegir almacén. Las reglas de inventario, la confirmación de operaciones y el alta de lotes con posición fijada quedan fuera de alcance.
