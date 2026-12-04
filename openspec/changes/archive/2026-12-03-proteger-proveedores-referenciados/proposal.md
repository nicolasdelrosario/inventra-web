## Why

Eliminar varios proveedores hace solicitudes independientes, con riesgo de borrar solo parte de la selección. También se pueden perder vínculos con productos, y la API acepta proveedores inactivos que el formulario de compras ya excluye.

## What Changes

- Eliminar una selección de proveedores como una sola operación. Rechazar el borrado si un proveedor está vinculado con un producto o una orden.
- Conservar la selección ante un conflicto y dirigir a la desactivación desde Editar.
- Permitir guardar la desactivación aunque el proveedor carezca de RUC u otros datos opcionales.
- Exigir un proveedor activo para guardar y enviar borradores, y permitir sustituir el proveedor inactivo de un borrador existente.
- Fuera de alcance quedan los cambios de esquema, la eliminación de vínculos y las reglas de recepción de órdenes ya enviadas.

## Capabilities

### New Capabilities

- `proveedores` establece la protección de vínculos y la eliminación atómica por empresa.

### Modified Capabilities

- `ordenes-compra` exige un proveedor activo al guardar y enviar borradores, y conserva las órdenes ya enviadas al desactivar un proveedor.

## Impact

- Servicio, API y diálogo de proveedores, y las operaciones de borradores de compra.
- Criterios de aceptación. Un conflicto conserva todos los proveedores de la selección. Una orden con proveedor inactivo muestra cómo continuar. Se puede recibir una orden enviada antes de la desactivación.
