## ADDED Requirements

### Requirement: Verificación del resultado de un traslado desde stock

Una respuesta de traslado con clave SHALL identificar la clave de la solicitud autorizada y validada. La hoja MUST confirmar el registro solo si recibe `204`, la misma clave y la ubicación válida de un movimiento. Una respuesta que no permite comprobar el resultado MUST conservar la solicitud pendiente.

#### Scenario: Confirmación incompleta o rechazo previo al servicio

- **WHEN** se recibe una respuesta de éxito con estado, clave o ubicación incompatibles, o un rechazo previo a la consulta de la clave
- **THEN** la hoja SHALL conservar los datos y la clave de la solicitud y ofrecer un reintento

#### Scenario: El servicio confirma un rechazo para la misma clave

- **WHEN** el servicio rechaza el traslado para la misma clave con una respuesta de validación o conflicto
- **THEN** la hoja SHALL conservar los campos editables y actualizar la disponibilidad antes de permitir otro envío, que usará una clave nueva
- **AND** si la cantidad supera el saldo actualizado, SHALL mostrar el límite junto al campo y bloquear el envío hasta corregirlo

### Requirement: Continuidad de las acciones en Control de stock

Al cerrar una hoja de ajuste o traslado, la interfaz SHALL devolver el foco al control que la abrió si continúa presente y mantener disponible la tabla para teclado y puntero.

#### Scenario: Cerrar una operación y abrir otra en la misma posición

- **WHEN** se cierra una hoja desde Control de stock
- **THEN** la persona SHALL poder abrir otra acción de stock sin recargar la página
