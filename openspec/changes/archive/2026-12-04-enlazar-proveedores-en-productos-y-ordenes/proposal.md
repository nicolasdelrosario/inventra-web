# Proposal

## Why

La ficha de un proveedor ya está disponible desde Proveedores. Las fichas de producto y de orden muestran su nombre como texto, por lo que consultar el contacto o los adjuntos obliga a buscarlo manualmente. Buscar por nombre también puede llevar a otro proveedor si ambos se llaman igual.

## What Changes

- Enlazar el proveedor de una orden de compra y cada proveedor vinculado a un producto con su ficha exacta.
- Mostrar el enlace para usuarios con permiso de lectura de proveedores y conservar el acceso a la ficha de proveedores inactivos vinculados.

## Capabilities

### Modified Capabilities

- `proveedores` incorpora enlaces contextuales desde compras y catálogo a la ficha del proveedor.

## Impact

El cambio afecta la ficha de una orden, la tabla de proveedores de un producto y la presentación del enlace en el listado de proveedores. Se verifica con un proveedor inactivo que comparte nombre con otro registro.
