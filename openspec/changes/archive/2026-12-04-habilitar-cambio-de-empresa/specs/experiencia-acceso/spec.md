## ADDED Requirements

### Requirement: Cambiar de empresa desde el menú de cuenta

Una persona con una sesión válida y acceso a más de una empresa activa SHALL poder abrir el selector desde el menú de cuenta. El selector MUST mostrar únicamente las empresas permitidas por sus membresías activas, distinguir la empresa actual y usar etiquetas de rol en español.

#### Scenario: Cambio entre empresas con roles distintos

- **WHEN** la persona elige otra empresa desde el selector
- **THEN** el servidor MUST comprobar la membresía y activar la empresa elegida. La pestaña SHALL abrir el Resumen con los datos y permisos de esa empresa mediante una carga nueva.

#### Scenario: Cancelación o error

- **WHEN** la persona vuelve al Resumen desde el selector o la activación falla
- **THEN** la empresa activa MUST conservarse. Si falla la solicitud, el selector SHALL presentar el motivo cuando esté disponible y permitir otro intento.

#### Scenario: Una sola empresa o demo

- **WHEN** la sesión corresponde a una demo o solo tiene acceso a una empresa activa
- **THEN** el menú de cuenta SHALL omitir la acción de cambiar de empresa

#### Scenario: Uso en móvil

- **WHEN** se usa el selector en una pantalla estrecha o con teclado
- **THEN** la empresa actual, los nombres largos y las acciones SHALL permanecer legibles y operables sin desplazamiento horizontal
