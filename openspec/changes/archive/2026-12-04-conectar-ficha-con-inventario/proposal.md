## Why

La ficha de producto muestra precios y umbrales, y obliga a repetir la búsqueda en Control de stock o Kardex para consultar la operación. Una consulta de Kardex por el filtro de producto habitual pierde ese filtro al cambiar al modo avanzado.

## What Changes

- Mostrar en la ficha las existencias físicas, reservadas y transferibles del producto a quienes pueden leer stock.
- Enlazar desde la ficha al stock y al Kardex del producto según los permisos de destino. Identificar el producto y ofrecer volver a su ficha desde esas vistas cuando se puede leer.
- Mantener el alcance de producto del Kardex en todos los modos de filtro, páginas y exportación.
- Validar los identificadores de la ficha y de sus vistas enlazadas antes de consultarlos.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` muestra el saldo agregado del producto y enlaza con las posiciones autorizadas.
- `kardex-e-historial` conserva el alcance de producto de los enlaces desde el catálogo.

## Impact

El resumen reutiliza el cálculo por posición del stock transferible. Las escrituras de inventario conservan sus reglas y la ficha usa el sistema visual existente.
