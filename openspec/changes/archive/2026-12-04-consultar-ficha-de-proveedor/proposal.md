# Proposal

## Why

Los adjuntos históricos del proveedor se consultan desde la hoja de edición. Las personas con permiso de lectura necesitan acceder a los datos y documentos del proveedor desde el listado.

## What Changes

- Enlazar el nombre del proveedor con una ficha que muestre su estado, datos registrados, notas y adjuntos históricos.
- Autorizar la consulta con el permiso de lectura de proveedores y resolver el identificador dentro de la empresa activa.

## Capabilities

### Modified Capabilities

- `proveedores` incorpora el acceso de lectura a una ficha individual desde el listado.

## Impact

La ficha usa la sección compartida de adjuntos históricos. La aceptación incluye usuarios de solo lectura, proveedores inactivos y enlaces a registros ajenos.
