## ADDED Requirements

### Requirement: Conservación de almacenes asignados a órdenes de compra

La baja individual o múltiple de almacenes SHALL conservar el destino de las órdenes de compra en cualquier estado. La validación y la baja SHALL aplicarse en una transacción.

#### Scenario: Baja de una selección con un destino asignado
- **WHEN** se intenta eliminar un almacén asociado con una orden de compra, aunque todavía no tenga stock, lotes o movimientos
- **THEN** el servidor SHALL responder `409`, conservar la selección completa y mantener el vínculo de la orden; el diálogo SHALL presentar el conflicto

#### Scenario: Guardar un destino al mismo tiempo que se intenta eliminar
- **WHEN** se guarda una orden mientras se elimina el almacén que usaría como destino
- **THEN** si la orden guarda primero el destino, el almacén SHALL conservarse y la baja SHALL rechazarse; si se elimina primero el almacén, la orden SHALL rechazar ese destino sin aplicar cambios
