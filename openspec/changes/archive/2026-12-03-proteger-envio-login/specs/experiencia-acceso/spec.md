## ADDED Requirements

### Requirement: Envío seguro del formulario de inicio de sesión
El formulario de inicio de sesión MUST mantener el correo y la contraseña fuera de la URL. MUST habilitar el envío al estar interactivo y permitir corregir y reintentar después de un error.

#### Scenario: El formulario aún no está interactivo
- **WHEN** la persona introduce información y pulsa Intro antes de que React procese el formulario
- **THEN** el formulario MUST impedir el envío y mantener la URL libre de credenciales

#### Scenario: Error de autenticación
- **WHEN** el servidor rechaza el inicio de sesión
- **THEN** el formulario MUST anunciar el error y permitir otro intento mediante POST
