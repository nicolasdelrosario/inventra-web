## MODIFIED Requirements

### Requirement: Una persona solo edita sus propios nombres y apellidos
La aplicación SHALL permitir a una persona autenticada actualizar únicamente sus campos `name`, `paternalLastName` y `maternalLastName`, identificando el usuario objetivo desde la sesión validada en servidor.

#### Scenario: Guardar datos personales propios
- **WHEN** una persona autenticada envía valores válidos para sus nombres y apellidos
- **THEN** el sistema SHALL guardar esos campos en su propia cuenta y SHALL conservar email, contraseña, avatar y membresías sin cambios

#### Scenario: Intento de cambiar campos ajenos al perfil
- **WHEN** una solicitud de perfil incluye un usuario objetivo, email, contraseña, avatar o rol manipulados
- **THEN** el servidor SHALL rechazar los campos no permitidos y SHALL actualizar únicamente la cuenta de la sesión autenticada

#### Scenario: Corregir un campo del perfil
- **WHEN** el formulario detecta un campo inválido
- **THEN** SHALL asociar el mensaje de validación al campo correspondiente

#### Scenario: Reintentar el guardado del perfil
- **WHEN** el guardado se rechaza o se interrumpe
- **THEN** el formulario SHALL conservar lo escrito, presentar junto al botón un error que reciba el foco y permitir reintentar

#### Scenario: Consultar el perfil de la demo
- **WHEN** una persona consulta su perfil desde la demo
- **THEN** la página SHALL explicar que los datos de cuenta son de solo lectura y SHALL mostrarlos sin una acción de guardado
