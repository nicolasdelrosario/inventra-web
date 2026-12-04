## ADDED Requirements

### Requirement: Recuperación de una recepción pendiente
El formulario SHALL permitir corregir un rechazo de validación confirmado de la primera solicitud. Ante un resultado indeterminado SHALL mantener las partidas y la clave de idempotencia para el reintento en la misma pestaña.

#### Scenario: Primera solicitud rechazada por validación
- **WHEN** la primera solicitud de recepción recibe un rechazo de validación confirmado por el servicio
- **THEN** el formulario SHALL anunciar el error y mantener los valores editables para una nueva solicitud

#### Scenario: Recarga tras perder la respuesta
- **WHEN** la respuesta de recepción se pierde y se vuelve a abrir la orden en la misma pestaña con almacenamiento disponible
- **THEN** el formulario SHALL ofrecer la confirmación con las mismas partidas y clave de idempotencia, aunque la orden ya se haya completado, y SHALL reflejar el resultado sin duplicar el movimiento

### Requirement: Referencia de movimientos de recepción
El movimiento de cada recepción aceptada SHALL tener una referencia única que incluya el número de la orden y permita identificar la recepción de origen.

#### Scenario: Varias recepciones de una orden
- **WHEN** se registran recepciones distintas para completar una misma orden
- **THEN** cada operación SHALL conservar su referencia y reflejar sus cantidades una sola vez en existencias, lotes y kardex

### Requirement: Lotes elegibles y continuidad del borrador
El formulario SHALL ofrecer lotes del almacén de destino asociados con partidas pendientes y SHALL identificar cuándo falta un lote requerido. Al guardar un borrador nuevo SHALL abrir la orden creada. Ante un error de guardado SHALL preservar los datos editables y anunciar el resultado.

#### Scenario: No hay lotes para la variante pendiente
- **WHEN** una partida con gestión por lotes está pendiente y carece de un lote en el almacén de destino
- **THEN** el formulario SHALL indicar que hace falta registrar el lote y permitir trabajar con otras partidas elegibles

#### Scenario: Borrador guardado o rechazado
- **WHEN** una persona intenta guardar un borrador
- **THEN** la interfaz SHALL abrir el detalle al crear la orden o mantener los datos y mostrar el error si el servidor rechaza el guardado
