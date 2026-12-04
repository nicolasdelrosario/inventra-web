# Design

## Context

La API y PostgreSQL representan los precios en céntimos enteros. Los formularios reciben importes en soles y deben conservar el texto durante la edición de un decimal.

## Decisions

- Validar la sintaxis decimal del formulario y convertir después al mismo esquema de céntimos usado por el servidor. Usar rótulos de precio en soles asociados con cada campo y sus mensajes.
- Recortar nombres, SKU y códigos de barras. Guardar como nulo un código de barras explícitamente vacío u omitido al crearlo. Al editar, conservar el valor previo si se omite ese campo.
- Traducir las restricciones de unicidad de PostgreSQL a conflictos con un mensaje del catálogo. La base de datos aplica las restricciones incluso con escrituras simultáneas. Los formularios mantienen el borrador abierto para corregirlo.
