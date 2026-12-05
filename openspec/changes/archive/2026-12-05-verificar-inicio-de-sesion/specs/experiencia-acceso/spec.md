## ADDED Requirements

### Requirement: Sesión confirmada al iniciar sesión

El formulario MUST verificar la respuesta de acceso y la sesión activa antes de anunciar éxito, limpiar los campos o navegar. MUST conservar el bloqueo del envío previo a la hidratación.

#### Scenario: Respuesta sin sesión o datos incoherentes

- **WHEN** el acceso devuelve una respuesta incompleta o no se confirma la cuenta y su contexto de empresa
- **THEN** el formulario SHALL conservar los campos y permitir reintentar sin anunciar el inicio de sesión

#### Scenario: Envío con el teclado

- **WHEN** una persona mantiene el foco sobre el botón de acceso mientras espera
- **THEN** el botón SHALL conservar el foco, impedir un envío simultáneo y quedar asociado al aviso en caso de fallo
