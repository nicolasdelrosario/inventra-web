## ADDED Requirements

### Requirement: Acceso al historial de compras desde el proveedor

La ficha de un proveedor activo o inactivo SHALL ofrecer acceso a sus órdenes de compra a personas con permiso `READ_ORDER`. El enlace MUST identificar al proveedor exacto.

#### Scenario: Revisar órdenes relacionadas

- **WHEN** una persona autorizada consulta la ficha del proveedor
- **THEN** «Ver órdenes de compra» SHALL abrir el historial de ese proveedor dentro de la empresa activa.
