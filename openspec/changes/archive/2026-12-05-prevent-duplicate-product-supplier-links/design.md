## Context

La ficha obtenía el listado general de proveedores activos. Las mutaciones ya verifican que el producto, el vínculo editado y el proveedor correspondan a la empresa. La base de datos mantiene un índice único por producto y proveedor.

## Goals / Non-Goals

- Mantener el selector al día aunque la tabla tenga filtros o varias páginas.
- Resolver carreras de escritura con un resultado comprensible y preservar el vínculo original.

## Decisions

- Consultar identificador y nombre de proveedores activos y aún no vinculados mediante una consulta del producto, con permisos de edición de producto y lectura de proveedores.
- Usar el índice existente como árbitro de las escrituras concurrentes. Traducir la violación específica a un conflicto HTTP 409.
- Cuando una escritura falla, mostrar el error junto al selector y actualizar las opciones. Limpiar el proveedor elegido si queda fuera de las opciones y conservar los demás campos ingresados.

## Risks / Trade-offs

- Un proveedor puede quedar vinculado mientras otra persona mantiene la hoja abierta. La API comunica el conflicto y el selector vuelve a consultar las opciones.
