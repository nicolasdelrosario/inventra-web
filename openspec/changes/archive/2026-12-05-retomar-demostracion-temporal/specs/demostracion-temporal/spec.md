## ADDED Requirements

### Requirement: Continuidad de la demostración

El sistema MUST decidir el acceso a la página de demo a partir de la sesión verificada en el servidor. Una sesión demo vigente MUST conservar su espacio y vencimiento ante solicitudes repetidas de inicio. La interfaz del espacio demo MUST mostrar su fecha y hora de vencimiento.

#### Scenario: Retomar una demo vigente

- **WHEN** un visitante con una demo vigente abre `/demo` o vuelve a solicitar el inicio
- **THEN** el sistema MUST conservar el espacio y su fecha de vencimiento
- **AND** una solicitud repetida MUST conservar el cupo de creación y la cookie de sesión

#### Scenario: Abrir la demo con una cookie vencida

- **WHEN** un visitante abre `/demo` con una cookie que ya no corresponde a una sesión vigente
- **THEN** el sistema MUST mostrar el mismo flujo que a un visitante sin sesión, sujeto a la disponibilidad y a la cuota de creación

#### Scenario: Abrir la demo con una sesión de empresa

- **WHEN** una persona con sesión regular abre `/demo`
- **THEN** el sistema MUST dirigirla a su empresa activa o al selector de empresas si todavía no eligió una

#### Scenario: Acceder a la demo desde el inicio de sesión

- **WHEN** el inicio de sesión se muestra a un visitante sin sesión vigente y la solicitud tiene una IP confiable
- **THEN** la interfaz MUST ofrecer un enlace para probar la demo

#### Scenario: Consultar cuándo vence la demo

- **WHEN** un visitante está en el área de una demo vigente
- **THEN** el aviso MUST mostrar la fecha y hora de vencimiento en la zona horaria de Lima e indicar que los datos se eliminan al vencer
