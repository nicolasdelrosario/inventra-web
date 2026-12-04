## ADDED Requirements

### Requirement: Validación del importe exacto sobre saldos sin valoración

El Kardex SHALL incluir el importe total explícito al decidir si una operación con valor puede incorporarse a un saldo positivo sin valor registrado. Cuando existe historial secuenciado en la posición, el mensaje SHALL identificar el producto, la variante y si el saldo pertenece al origen o al destino.

#### Scenario: Transferencia con costo unitario redondeado a cero
- **WHEN** la entrada en el almacén de destino tiene importe positivo y costo unitario redondeado a cero, y la posición de destino tiene existencias sin valoración
- **THEN** la transacción SHALL rechazar la transferencia y conservar existencias, secuencias e historial de ambos almacenes
