## ADDED Requirements

### Requirement: Recuperación de almacenes no disponibles en movimientos y traslados

El servidor MUST validar en la transacción que los almacenes de la operación pertenecen a la empresa activa. Para una referencia que ya no está disponible, SHALL devolver HTTP 409 e identificar si corresponde al origen o al destino. Una referencia ajena SHALL recibir la misma respuesta que una ausente, sin exponer datos de otra empresa.

#### Scenario: El destino se elimina mientras se prepara la operación

- **WHEN** el destino desaparece al preparar una entrada o un traslado desde Movimientos o Control de stock
- **THEN** el servidor SHALL conservar los movimientos, las existencias, las reservas, los lotes y el Kardex anteriores. Ante el rechazo confirmado, la hoja SHALL conservar el borrador, mostrar el aviso junto al destino y enfocar el selector.

#### Scenario: Un origen deja de estar disponible

- **WHEN** el origen seleccionado desaparece antes de que se registre el movimiento
- **THEN** la hoja SHALL identificar el origen y permitir sustituirlo. Un origen inactivo que todavía tenga existencias se SHALL poder usar conforme a las reglas vigentes.

#### Scenario: Confirmar la ubicación corregida

- **WHEN** una selección ya se conoce como no disponible o el usuario elige un reemplazo válido
- **THEN** la hoja SHALL impedir enviar la selección inválida y SHALL permitir confirmar el borrador corregido con una nueva clave. Una respuesta sin la clave esperada SHALL conservar el flujo existente de confirmación pendiente.
