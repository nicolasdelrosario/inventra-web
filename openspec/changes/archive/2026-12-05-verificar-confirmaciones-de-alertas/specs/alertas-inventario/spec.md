## ADDED Requirements

### Requirement: Confirmar lecturas y conteos antes de mostrarlos

El cliente MUST cotejar el estado 204 antes de anunciar el registro de una lectura. La campana SHALL mostrar un conteo validado o indicar su indisponibilidad.

#### Scenario: La respuesta de lectura no confirma el guardado

- **WHEN** una lectura individual o colectiva recibe una respuesta distinta de la confirmación esperada
- **THEN** la interfaz MUST evitar anunciar éxito y SHALL ofrecer un reintento junto al botón
- **AND** si la persona mantiene el foco en el botón, el error SHALL quedar asociado al control

#### Scenario: El conteo falla o tiene un formato inválido

- **WHEN** la campana recibe un error o un conteo inesperado
- **THEN** SHALL indicar que el contador no está disponible y conservar el enlace a Notificaciones
