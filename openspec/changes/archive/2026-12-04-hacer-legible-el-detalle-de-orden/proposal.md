## Why

En pantallas estrechas, la tabla del detalle recorta el costo unitario y deja poco espacio para identificar el producto. El SKU ya se consulta para editar la orden, pero falta en la lectura de sus partidas.

## What Changes

- Mostrar producto, variante, SKU disponible, cantidades pedidas y recibidas, y costo unitario en el ancho visible desde 320 px.
- Usar el ancho del contenido para adaptar las filas y conservar encabezados alineados en escritorio.
- Conservar los datos y permisos de la orden y los flujos de borrador y recepción.

## Capabilities

### Modified Capabilities

- `ordenes-compra`: lectura adaptable e identificación de las partidas en el detalle.

## Impact

Detalle de las órdenes y verificación en navegador. El SKU procede de la consulta de la orden ya autorizada.
