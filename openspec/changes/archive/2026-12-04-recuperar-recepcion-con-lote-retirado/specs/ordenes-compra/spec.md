## ADDED Requirements

### Requirement: Corrección de los lotes de una recepción no registrada

Tras la comprobación de idempotencia, una recepción que apunta a un lote que ya no corresponde a la posición de la orden SHALL devolver un conflicto recuperable de lotes. La transacción SHALL conservar la orden, el inventario y el Kardex cuando esa solicitud se rechace. El formulario SHALL recuperar las cantidades y permitir elegir los lotes disponibles de la partida en una solicitud nueva.

#### Scenario: Se retira un lote antes de confirmar una recepción pendiente
- **WHEN** una recepción queda pendiente de confirmación y se reintenta con un lote retirado antes de su registro
- **THEN** el servidor SHALL responder `409` y, si aún hay saldo pendiente, el formulario SHALL permitir conservar la cantidad y elegir un lote disponible con una clave nueva
