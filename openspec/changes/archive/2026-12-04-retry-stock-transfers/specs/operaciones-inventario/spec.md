## MODIFIED Requirements

### Requirement: Confirmación de transferencias iniciadas desde stock

Una transferencia confirmada SHALL exponer el movimiento registrado y mostrar una confirmación hasta cerrar la hoja. Los enlaces MUST respetar el permiso de lectura. La API SHALL deduplicar envíos con una clave de reintento por empresa y persona. La hoja MUST reutilizar la clave y los datos ante un resultado incierto.

#### Scenario: Transferencia confirmada

- **WHEN** la API confirma un traslado entre almacenes
- **THEN** la API SHALL devolver `204` con la ubicación del movimiento. La hoja SHALL mostrar la cantidad transferida y los almacenes cuando sus nombres estén disponibles. La persona autorizada SHALL poder abrir el detalle del movimiento.

#### Scenario: Resultado sin confirmar

- **WHEN** se pierde la respuesta o falla el servidor y la interfaz no puede confirmar el resultado
- **THEN** la hoja SHALL conservar la solicitud, ofrecer el reintento de los mismos datos y mostrar un enlace al historial filtrado si la persona tiene permiso. La solicitud SHALL poder recuperarse al reabrir la hoja en la misma pestaña si el almacenamiento está disponible.

#### Scenario: Reenvío de una transferencia registrada

- **WHEN** llegan varias copias de la misma transferencia con la misma clave, incluida una repetición con saldo actual insuficiente
- **THEN** la API SHALL devolver la ubicación del mismo movimiento a todas las solicitudes autorizadas que se completen. El stock, los lotes y el kardex MUST actualizarse una sola vez.

#### Scenario: Reutilización de una clave con datos distintos

- **WHEN** la misma persona reutiliza una clave registrada en su empresa con una cantidad, posición o almacén distinto
- **THEN** la API MUST devolver un conflicto sin registrar otro traslado ni modificar existencias, lotes o kardex.

#### Scenario: Compatibilidad sin clave

- **WHEN** un cliente autorizado envía una transferencia válida sin clave
- **THEN** la API SHALL registrarla con las validaciones habituales y devolver la ubicación del movimiento.
