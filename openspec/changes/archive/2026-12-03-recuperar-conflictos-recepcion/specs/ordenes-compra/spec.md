## MODIFIED Requirements

### Requirement: Recuperación de una recepción pendiente
El formulario SHALL permitir corregir un rechazo de validación confirmado de la primera solicitud. Ante un resultado indeterminado SHALL mantener las partidas y la clave de idempotencia para el reintento en la misma pestaña. Para una clave sin recepción previa, el servidor SHALL devolver `409` sin cambiar el inventario si la orden ya cerró o si el saldo de alguna partida resulta insuficiente.

#### Scenario: Primera solicitud rechazada por validación
- **WHEN** la primera solicitud de recepción recibe un rechazo de validación confirmado por el servicio
- **THEN** el formulario SHALL anunciar el error y mantener los valores editables para una nueva solicitud

#### Scenario: Recarga tras perder la respuesta
- **WHEN** la respuesta de recepción se pierde y se vuelve a abrir la orden en la misma pestaña con almacenamiento disponible
- **THEN** el formulario SHALL ofrecer la confirmación con las mismas partidas y clave de idempotencia, aunque la orden ya se haya completado, y SHALL reflejar el resultado sin duplicar el movimiento

#### Scenario: Conflicto definitivo al reintentar
- **WHEN** un reintento recibe `409` por saldo insuficiente o por cierre de la orden
- **THEN** el formulario SHALL anunciar el motivo, actualizar el estado de la orden y permitir editar los datos recuperados si todavía quedan partidas elegibles. El siguiente envío SHALL usar una clave nueva.

#### Scenario: Reintento sin un resultado definitivo
- **WHEN** el servidor o la conexión no pueden confirmar el resultado de un reintento
- **THEN** el formulario SHALL mantener las partidas y la clave para una confirmación posterior
