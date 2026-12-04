# Design

## Context

El reporte ya consulta los registros de stock y movimientos de la empresa activa. Control de stock admite `stockId` para una posición y `stockProductId` para todas las posiciones de un producto. El detalle de movimiento valida el identificador y los permisos en el servidor.

## Decisions

- Incluir el identificador de origen en la consulta existente. Usar la columna Producto para enlaces de stock y la columna Referencia para enlaces de movimientos.
- Mostrar el enlace cuando el rol pueda leer el destino. Usar la variante y el almacén en el nombre accesible del enlace a una posición.
- Solicitar los destinos al abrir el enlace y mantener la exportación basada en las columnas declaradas del reporte.
