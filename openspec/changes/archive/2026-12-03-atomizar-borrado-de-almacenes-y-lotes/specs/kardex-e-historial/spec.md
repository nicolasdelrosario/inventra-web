## ADDED Requirements

### Requirement: Borrado atómico de selecciones de lotes y almacenes

El sistema MUST eliminar cada selección de lotes o de almacenes como una sola operación autorizada de la empresa activa. MUST conservar todos los registros cuando falte uno, pertenezca a otra empresa o tenga saldo o referencias protegidas. El diálogo MUST mostrar el conflicto y permitir volver a la selección.

#### Scenario: Registro protegido dentro de la selección

- **WHEN** una selección incluye un almacén referenciado o un lote con saldo, historial o una recepción asociada
- **THEN** el servidor rechaza la selección completa y conserva los identificadores y referencias existentes

#### Scenario: Movimiento concurrente sobre un lote

- **WHEN** coincide el borrado de una selección con un movimiento que usa uno de esos lotes
- **THEN** el resultado conserva la coherencia del lote, el movimiento, las existencias y el kardex sin borrar parcialmente la selección
