# Proposal

## Why

Dos responsables con el mismo nombre producen opciones indistinguibles en los filtros de almacenes y movimientos. El selector básico también usa el texto de la etiqueta para identificar las opciones, lo que impide recorrer correctamente opciones con nombres iguales.

## What Changes

- Identificar cada opción de filtro por su valor estable, con búsqueda por su etiqueta visible.
- Mostrar el nombre completo y el correo de los responsables que el listado puede consultar.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` define la identificación y búsqueda de responsables con nombres compartidos.

## Impact

Selector básico y columnas de almacenes y movimientos. La consulta conserva el filtrado por identificador y los permisos de lectura de usuarios.
