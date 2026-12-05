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

### Requirement: Recuperar una pestaña con una sesión anterior

Las pestañas de la aplicación SHALL comprobar la sesión al recibir un aviso de cambio y al regresar a una vista protegida. Si la sesión activa difiere del contexto de una vista abierta, la interfaz MUST impedir interacciones con el espacio anterior y avisar antes de abandonar el documento.

#### Scenario: Cambio en otra pestaña con una edición abierta

- **WHEN** se cambia de empresa en una pestaña y otra conserva un formulario de la empresa anterior
- **THEN** la segunda pestaña SHALL anunciar el cambio sin recargarse por sí sola y SHALL advertir que se perderán las ediciones sin guardar al continuar a la sesión actual

#### Scenario: Pestaña que no recibió el aviso

- **WHEN** se vuelve a mostrar una pestaña o se restaura una página y la sesión ya cambió
- **THEN** la vista SHALL comprobar la sesión y ofrecer la misma salida al contexto actual

### Requirement: Recuperar la activación después de crear una empresa

El alta SHALL activar la empresa mediante la membresía recién creada y abrir su Resumen con una carga nueva. La confirmación de creación SHALL permanecer disponible si la activación falla. El alta inicial SHALL verificar dentro de la transacción que la cuenta aún no tenga una empresa disponible.

#### Scenario: Falla la activación después de guardar

- **WHEN** el alta se confirma y la activación falla
- **THEN** la interfaz SHALL identificar la empresa guardada, anunciar el error y permitir reintentar la activación de esa empresa sin repetir el alta

#### Scenario: Retomar tras recargar

- **WHEN** una cuenta autenticada sin empresa seleccionada abre de nuevo el alta y ya tiene una membresía activa
- **THEN** la interfaz SHALL continuar en el selector de sus empresas autorizadas

#### Scenario: Falla la creación

- **WHEN** el servidor rechaza el alta
- **THEN** el formulario SHALL conservar los datos y anunciar el error para que la persona pueda corregirlos y volver a enviarlos

#### Scenario: La respuesta se pierde después de guardar

- **WHEN** el navegador pierde la respuesta de creación y la persona vuelve a enviar el formulario
- **THEN** el sistema SHALL reconocer la empresa disponible de la cuenta autenticada y abrir el selector sin crear otra empresa ni otro registro de alta

#### Scenario: Dos solicitudes de alta inicial de la misma cuenta

- **WHEN** se reciben dos solicitudes válidas de alta inicial para una cuenta sin membresía activa
- **THEN** el servidor SHALL serializar las comprobaciones y guardar una sola empresa, una sola membresía y sus eventos de auditoría en una sola transacción

### Requirement: Sesión confirmada al iniciar sesión

El formulario MUST verificar la respuesta de acceso y la sesión activa antes de anunciar éxito, limpiar los campos o navegar. MUST conservar el bloqueo del envío previo a la hidratación.

#### Scenario: Respuesta sin sesión o datos incoherentes

- **WHEN** el acceso devuelve una respuesta incompleta o no se confirma la cuenta y su contexto de empresa
- **THEN** el formulario SHALL conservar los campos y permitir reintentar sin anunciar el inicio de sesión

#### Scenario: Envío con el teclado

- **WHEN** una persona mantiene el foco sobre el botón de acceso mientras espera
- **THEN** el botón SHALL conservar el foco, impedir un envío simultáneo y quedar asociado al aviso en caso de fallo
