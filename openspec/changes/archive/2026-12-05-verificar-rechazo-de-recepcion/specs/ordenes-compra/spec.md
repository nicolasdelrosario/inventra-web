## MODIFIED Requirements

### Requirement: Recuperación de una recepción pendiente
El formulario SHALL conservar las partidas y la clave en la misma pestaña hasta confirmar el registro o el rechazo. Para una clave sin recepción previa, la API SHALL devolver `409` sin cambiar el inventario si la orden cerró o el saldo es insuficiente. Para una solicitud validada y autorizada con clave UUID, la API SHALL identificar la orden y la clave en `x-inventra-purchase-receipt-request`.

#### Scenario: Primera solicitud rechazada por validación
- **WHEN** la primera solicitud de recepción recibe un `400` o `409` con la orden y la clave de la solicitud
- **THEN** el formulario SHALL anunciar el error y mantener los valores editables para una nueva solicitud.

#### Scenario: Recarga tras perder la respuesta
- **WHEN** la respuesta de recepción se pierde y se vuelve a abrir la orden en la misma pestaña con almacenamiento disponible
- **THEN** el formulario SHALL ofrecer la confirmación con las mismas partidas y clave de idempotencia, aunque la orden ya se haya completado, y SHALL reflejar el resultado sin duplicar el movimiento.

#### Scenario: Conflicto definitivo al reintentar
- **WHEN** un reintento recibe `400` o `409` con la orden y la clave de la solicitud
- **THEN** el formulario SHALL anunciar el motivo, actualizar el estado de la orden y permitir editar los datos recuperados si todavía quedan partidas elegibles. El siguiente envío SHALL usar una clave nueva.

#### Scenario: Reintento sin un resultado definitivo
- **WHEN** el servidor o la conexión no pueden confirmar el resultado de una recepción, la sesión cambió, el rechazo carece de la orden y la clave esperadas o el cuerpo de éxito no identifica la orden, la clave y el movimiento esperados
- **THEN** el formulario SHALL mantener las partidas y la clave para una confirmación posterior. El botón de confirmación SHALL conservar el foco mientras se realiza el envío.

#### Scenario: Confirmación con el movimiento registrado
- **WHEN** el servicio confirma una recepción inicial o un reintento con la orden, la clave y el movimiento correspondientes
- **THEN** el formulario SHALL anunciar el resultado, retirar la solicitud pendiente y enlazar el movimiento exacto si la sesión cuenta con `READ_MOVEMENT`.

#### Scenario: Cliente con clave de texto
- **WHEN** un cliente autorizado envía una recepción válida con una clave de texto no UUID
- **THEN** la API SHALL aplicar las mismas reglas de registro y reintento para esa clave.
