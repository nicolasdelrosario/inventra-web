## ADDED Requirements

### Requirement: Configuración de acuerdo con el permiso efectivo

La navegación de Configuración MUST mostrar cada opción que el rol puede abrir. La página de Empresa MUST ofrecer edición solo con permiso administrativo de empresa.

#### Scenario: Consultar la empresa sin permiso de edición

- **WHEN** una persona con permiso de lectura abre Empresa desde Configuración
- **THEN** ve los datos de la empresa activa sin controles de edición o guardado

#### Scenario: Abrir notificaciones con rol Empleado

- **WHEN** una persona con rol Empleado abre Configuración
- **THEN** puede acceder a Notificaciones desde el menú y no se incluyen destinos para los que carece de permiso

#### Scenario: Consultar destinos de grupo

- **WHEN** una opción comparte URL con un grupo del menú
- **THEN** la ruta visible y la comprobación de permiso identifican la opción específica
