## ADDED Requirements

### Requirement: Comprobación de la respuesta del registro manual

La API SHALL identificar la clave de la solicitud de movimiento validada y autorizada. La hoja MUST confirmar el registro solo al recibir `201`, la misma clave y un identificador válido de movimiento.

#### Scenario: Respuesta sin confirmación verificable

- **WHEN** la respuesta tiene otro estado de éxito, carece de la clave solicitada o contiene un identificador inválido
- **THEN** la hoja SHALL conservar la solicitud original y permitir reintentar sin perder el foco durante la consulta. Al cerrar la hoja, el foco SHALL volver a la acción de origen.

#### Scenario: Rechazo de dominio

- **WHEN** la API devuelve `400` o `409` con la clave original para un rechazo definitivo
- **THEN** la hoja SHALL devolver el formulario con sus valores para corregirlos. Si falta la clave o no coincide, la solicitud SHALL seguir pendiente.

#### Scenario: Cliente sin clave

- **WHEN** una solicitud autorizada se envía sin clave y se registra el movimiento
- **THEN** la API SHALL devolver `201` con el movimiento registrado.
