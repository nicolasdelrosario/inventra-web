## MODIFIED Requirements

### Requirement: Capacidad de saldo al ingresar existencias

Una entrada, una transferencia o una recepción SHALL respetar el saldo máximo de 2 147 483 647 unidades por posición y por lote. El sistema SHALL comprobar el saldo bajo los bloqueos de inventario y sumar todas las partidas dirigidas a la misma posición. El rechazo SHALL conservar el inventario, los lotes, los movimientos, el Kardex y el estado de recepción.

#### Scenario: Varias partidas exceden la capacidad de destino

- **WHEN** la cantidad total para un producto y variante excede las unidades adicionales que caben en el destino
- **THEN** el servidor SHALL devolver `409` con la identificación de la partida, el almacén y la capacidad disponible antes de la operación. El formulario SHALL conservar los datos de la solicitud para su corrección

#### Scenario: Transferir o recibir hasta el límite exacto

- **WHEN** las unidades ingresadas caben exactamente en el saldo de destino
- **THEN** el sistema SHALL registrar la operación y sus saldos si se cumplen las demás reglas de inventario

#### Scenario: El aviso de recepción queda fuera del área visible

- **WHEN** la recepción se rechaza y el mensaje queda fuera de la pantalla
- **THEN** el formulario SHALL llevar el aviso al área visible y conservar la cantidad para corregirla

#### Scenario: Lote histórico con saldo al límite

- **WHEN** el saldo de la posición admite la cantidad pero el lote seleccionado la rechaza por su límite
- **THEN** el servidor SHALL devolver `409`, identificar el lote y conservar los datos de la operación

#### Scenario: Partidas de la misma variante con UUID de distinta escritura

- **WHEN** varias partidas de una misma posición escriben sus UUID con distintas combinaciones de mayúsculas y minúsculas
- **THEN** el servidor sumará todas sus cantidades para verificar la capacidad del destino y devolverá el mismo conflicto de capacidad si se supera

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

#### Scenario: Repetir un movimiento con otra escritura de los UUID

- **WHEN** se repite con la misma clave un movimiento cuya huella se calculó con UUID normalizados y el único cambio en las referencias es su escritura en mayúsculas o minúsculas
- **THEN** el servidor devolverá el movimiento original sin repetir efectos. Los registros de huellas anteriores seguirán admitiendo el reenvío de su solicitud original
