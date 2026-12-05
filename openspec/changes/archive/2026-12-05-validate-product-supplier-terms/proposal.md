## Why

La hoja de alta valida un precio escrito en soles como si ya estuviera en céntimos. La edición abre los precios ausentes como cero y la API admite algunos importes que PostgreSQL no puede guardar.

## What Changes

- Validar y guardar el precio opcional y el plazo de entrega con las mismas reglas al agregar y editar un proveedor de producto.
- Distinguir un precio de cero de un precio sin registrar, tanto al editar como en el listado.
- Indicar las unidades de cada campo y enfocar la primera corrección pendiente al enviar.

## Capabilities

### New Capabilities

### Modified Capabilities

- `proveedores` describe los términos de compra asociados a un producto.

## Impact

Cambian las hojas de proveedor en la ficha de producto y los esquemas de escritura de sus rutas API. La ruta comprueba el permiso y el servicio verifica la empresa y las relaciones antes de guardar.
