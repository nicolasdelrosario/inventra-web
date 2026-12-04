# experiencia-acceso Specification

## Purpose

Ofrecer una experiencia coherente y accesible para iniciar sesión, recuperar acceso y completar onboarding de empresa.

## Requirements

### Requirement: Experiencia coherente de acceso y onboarding
El sistema MUST presentar login, recuperación de contraseña y creación o selección de empresa con una identidad visual coherente con Inventra y MUST mantener disponibles sus acciones existentes en pantallas móviles y de escritorio.

#### Scenario: Persona sin empresa accede al onboarding
- **WHEN** una persona autenticada sin empresa visita creación o selección de empresa
- **THEN** puede identificar y usar las acciones disponibles sin desbordamiento horizontal ni bloqueo visual

#### Scenario: Pantalla de acceso en móvil
- **WHEN** una persona abre login o recuperación en un dispositivo móvil
- **THEN** puede leer los textos, alcanzar los campos y completar la acción principal sin desplazamiento horizontal

### Requirement: Controles y errores accesibles
El sistema MUST proporcionar etiquetas identificables, foco visible y mensajes de error comprensibles para los formularios de acceso; MUST conservar la navegación por teclado y los estados de espera existentes.

#### Scenario: Error de validación
- **WHEN** una persona envía datos inválidos o falla una solicitud
- **THEN** la interfaz presenta el error correspondiente sin perder la posibilidad de corregir y reintentar

#### Scenario: Navegación por teclado
- **WHEN** una persona recorre los controles mediante teclado
- **THEN** puede identificar el foco y alcanzar los controles interactivos en orden coherente

### Requirement: Seguridad de sesión y recuperación conservada
El sistema MUST conservar las protecciones y los resultados existentes de autenticación, aislamiento de sesión y recuperación de contraseña durante el rediseño.

#### Scenario: Recuperación de cuenta
- **WHEN** se solicita recuperar contraseña para una cuenta existente o inexistente
- **THEN** la respuesta observable permanece genérica y no expone tokens en la página ni el contenido de cuentas

#### Scenario: Sesión revocada
- **WHEN** se presenta una cookie de sesión anterior al restablecimiento de contraseña
- **THEN** las rutas protegidas rechazan la sesión y el acceso a login permanece disponible sin bucle

### Requirement: Destino accesible al iniciar sesión

El inicio de sesión con una sola empresa activa MUST abrir el Resumen para cualquier rol de esa empresa, salvo al retomar una invitación válida.

#### Scenario: Cuenta de solo lectura en una empresa

- **WHEN** la persona inicia sesión con una única membresía activa de solo lectura
- **THEN** ve el Resumen sin pasar por una vista que exija permiso para administrar usuarios

### Requirement: Envío seguro del formulario de inicio de sesión
El formulario de inicio de sesión MUST mantener el correo y la contraseña fuera de la URL. MUST habilitar el envío al estar interactivo y permitir corregir y reintentar después de un error.

#### Scenario: El formulario aún no está interactivo
- **WHEN** la persona introduce información y pulsa Intro antes de que React procese el formulario
- **THEN** el formulario MUST impedir el envío y mantener la URL libre de credenciales

#### Scenario: Error de autenticación
- **WHEN** el servidor rechaza el inicio de sesión
- **THEN** el formulario MUST anunciar el error y permitir otro intento mediante POST
