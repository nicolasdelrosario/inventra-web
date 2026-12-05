## Why

Control de stock, Lotes y Kardex envían fichas completas de productos y almacenes para construir selectores que muestran sus nombres. Buscar por SKU devuelve una lista vacía y los productos que comparten un nombre aparecen con la misma etiqueta.

## What Changes

- Proyectar identificador y nombre para los selectores de productos y almacenes. Incluir el SKU en las opciones de producto para distinguir nombres iguales.
- Usar la misma proyección de almacenes en Movimientos y durante la confirmación de un movimiento.
- Buscar productos por nombre o SKU y mantener las selecciones por identificador.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` define el alcance y los datos que reciben los selectores de inventario.

## Impact

Se reduce la carga inicial de cuatro listados. Los selectores siguen usando las referencias autorizadas de la empresa activa y los enlaces conservan sus parámetros.
