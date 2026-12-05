## ADDED Requirements

### Requirement: Confirmación y reintentos del registro de movimientos

El registro general de movimientos SHALL aceptar una clave de reintento opcional por empresa y persona. Una solicitud repetida con la misma clave y datos MUST confirmar el movimiento original. La hoja MUST conservar y reutilizar la solicitud mientras su resultado sea incierto. Todas las solicitudes MUST cumplir la autorización habitual.

#### Scenario: Registro confirmado

- **WHEN** la API confirma una entrada, salida o transferencia manual
- **THEN** SHALL devolver `201` con el movimiento. La hoja SHALL mantener una confirmación con enlace a ese movimiento mientras siga abierta.

#### Scenario: Reintento de un registro ya guardado

- **WHEN** se repite una solicitud autorizada con la misma clave y los mismos datos, incluso en paralelo o tras un cambio de saldo
- **THEN** la API SHALL devolver el mismo movimiento. El stock, los lotes y el kardex MUST reflejar una sola operación.

#### Scenario: Datos distintos para la misma clave

- **WHEN** la misma persona reutiliza una clave confirmada en la empresa con datos diferentes
- **THEN** la API MUST devolver `409` sin cambiar movimientos, stock, lotes ni kardex.

#### Scenario: Recuperación de una respuesta perdida

- **WHEN** la interfaz pierde la respuesta o recibe un resultado incierto
- **THEN** SHALL mostrar el contexto del movimiento pendiente y permitir reenviar el cuerpo original. Si el almacenamiento está disponible, SHALL conservar esa opción al recargar la misma pestaña.

#### Scenario: Rechazo definitivo

- **WHEN** la API rechaza el registro de forma definitiva
- **THEN** la hoja SHALL devolver el formulario con los datos del registro para corregirlo.

#### Scenario: Registro sin clave

- **WHEN** un cliente autorizado envía un registro válido sin clave
- **THEN** la API SHALL procesar la solicitud según las validaciones vigentes.
