## ADDED Requirements

### Requirement: Confirmación recuperable de un ajuste de stock

El ajuste iniciado desde la hoja SHALL incluir una clave de la empresa y el usuario. La confirmación SHALL grabarse en la misma transacción que el stock, los movimientos, el kardex y los eventos de auditoría que correspondan.

#### Scenario: Se pierde la confirmación

- **WHEN** se pierde la respuesta o la hoja recibe una confirmación incompatible con la clave
- **THEN** la hoja SHALL conservar la posición y las cantidades para reintentar la misma solicitud, incluso al volver a abrirla en la misma pestaña con almacenamiento disponible

#### Scenario: Reintento de un ajuste ya guardado

- **WHEN** vuelve a llegar un ajuste confirmado con la misma clave y contenido
- **THEN** el servidor SHALL confirmar el ajuste original sin actualizar el saldo vigente ni añadir otro movimiento, asiento o evento

#### Scenario: Cambió el saldo antes de guardar

- **WHEN** el ajuste aún no se ha aplicado y el servicio confirma que cambió el saldo de referencia
- **THEN** la hoja SHALL permitir revisar el nuevo saldo manteniendo los valores editados. Una nueva confirmación SHALL usar otra clave
