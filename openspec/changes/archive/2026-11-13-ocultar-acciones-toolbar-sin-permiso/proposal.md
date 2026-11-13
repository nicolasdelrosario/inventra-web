# Proposal

## Why

Se confirmó que una cuenta viewer ve la acción «Nuevo producto» en el toolbar de productos pese a no tener permiso de escritura. La especificación existente de `experiencia-global` ya establece que las acciones visibles deben corresponder a los permisos efectivos, por lo que hace falta cerrar esa brecha revisando de forma transversal los toolbars relacionados.

## What Changes

- Inspeccionar toolbars y acciones de listados relacionadas con el hallazgo, ocultando controles de escritura cuando falte el permiso efectivo correspondiente.
- Mantener acciones de lectura/exportación permitidas, el diseño responsive y la autorización de servidor ya existente.
- No cambiar permisos, roles ni reglas de autorización.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `experiencia-global`: precisar que las acciones de escritura de los listados, incluido productos, se muestran solo según permisos efectivos.

## Impact

- Área principal: toolbar de productos y toolbars/acciones relacionados que la inspección identifique.
- Pruebas de interfaz o componentes que validen visibilidad de acciones con perfiles admin y viewer.
- Sin cambios de API, datos, dependencias, permisos o autorización del servidor.
