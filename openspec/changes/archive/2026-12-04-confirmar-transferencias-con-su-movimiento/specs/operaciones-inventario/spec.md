## ADDED Requirements

### Requirement: Confirmación de transferencias iniciadas desde stock

Una transferencia de stock confirmada SHALL exponer el movimiento registrado y mostrar una confirmación que permanezca visible hasta cerrar la hoja. Los enlaces a movimientos MUST respetar los permisos de lectura de la sesión.

#### Scenario: Transferencia confirmada

- **WHEN** la API confirma un traslado entre almacenes
- **THEN** la API SHALL devolver `204` con la ubicación del movimiento. La hoja SHALL mostrar la cantidad transferida y los almacenes cuando sus nombres estén disponibles. La persona autorizada SHALL poder abrir el detalle del movimiento.

#### Scenario: Resultado sin confirmar

- **WHEN** se pierde la respuesta o falla el servidor y la interfaz no puede confirmar el resultado
- **THEN** la hoja SHALL conservar la edición, señalar que el resultado es incierto y ofrecer a la persona autorizada acceso a las transferencias de los almacenes seleccionados.
