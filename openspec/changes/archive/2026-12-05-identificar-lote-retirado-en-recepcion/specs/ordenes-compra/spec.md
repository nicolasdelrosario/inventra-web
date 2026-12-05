## MODIFIED Requirements

### Requirement: Corrección de los lotes de una recepción no registrada

Tras la comprobación de idempotencia, una recepción que apunta a un lote que ya no corresponde a la posición de la orden SHALL devolver un conflicto recuperable de lotes. La transacción SHALL conservar la orden, el inventario y el Kardex cuando esa solicitud se rechace. El formulario SHALL recuperar las cantidades y permitir elegir los lotes disponibles de la partida en una solicitud nueva.

#### Scenario: Se retira un lote antes de confirmar una recepción pendiente
- **WHEN** una recepción queda pendiente de confirmación y se reintenta con un lote retirado antes de su registro
- **THEN** el servidor SHALL responder `409` y, si aún hay saldo pendiente, el formulario SHALL permitir conservar la cantidad y elegir un lote disponible con una clave nueva

#### Scenario: Corregir un lote recuperado que ya no está disponible

- **WHEN** el formulario conserva una cantidad con un lote que ya no figura entre las opciones
- **THEN** la interfaz SHALL identificarlo como no disponible y mostrar el nombre anterior si lo conoce. MUST impedir volver a enviar esa cantidad hasta elegir un lote válido o dejarla en cero.

#### Scenario: Recibir los datos actualizados tras un rechazo confirmado

- **WHEN** la hoja recibe una vista nueva de la orden tras un rechazo confirmado
- **THEN** la hoja SHALL terminar el estado «Actualizando orden» y habilitar la edición del borrador con los datos actualizados.
