# Proposal

## Why

En las opciones de un producto, guardar omite el valor que sigue escrito en el campo de entrada. Un formulario abierto en una sesión anterior también puede reemplazar los valores guardados después por otra sesión.

## What Changes

- Incorporar al guardar el texto pendiente de un valor, con el mismo recorte y control de duplicados que al agregarlo de forma explícita.
- Proteger los nombres y valores de las opciones mediante revisión de edición, conservar el borrador y permitir abrir las opciones guardadas en otra pestaña.
- Identificar en la hoja los valores que se deben conservar porque ya están asociados a variantes. Dar nombres accesibles a los controles de valores y mantener espacio para leerlos en móvil.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario`: preservar los valores ingresados, los guardados en otra sesión y los que tienen una referencia de variante.

## Impact

Afecta las hojas de opciones y su actualización en la API. Permanece vigente el contrato anterior para clientes sin revisión. Las bajas completas de opciones, el stock y el Kardex quedan fuera del alcance.
