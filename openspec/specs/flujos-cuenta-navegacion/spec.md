# Flujos de cuenta y navegación Specification

## Purpose

Establece navegación segura y flujos de cuenta aprobados para empresas y trabajadores, manteniendo el registro general cerrado, los datos personales limitados y la autorización aislada por empresa.

## Requirements

### Requirement: La navegación solo ofrece destinos funcionales aprobados
La aplicación SHALL ocultar o retirar controles de navegación cuyo destino o acción no esté implementado y aprobado. No SHALL presentar un control inerte como si completara una operación. Las páginas legales SHALL describir Inventra con el contacto oficial y SHALL NOT afirmar prácticas, garantías o datos de terceros no verificados.

#### Scenario: Destino de configuración de inventario no está disponible
- **WHEN** el destino de configuración de inventario no existe o no está aprobado
- **THEN** la navegación SHALL omitir el enlace en lugar de dirigir a una ruta inexistente

#### Scenario: Acción de cuenta no está definida
- **WHEN** la acción de cuenta carece de flujo de destino aprobado
- **THEN** la interfaz SHALL ocultar o retirar el control y no SHALL mostrarlo como acción operativa

#### Scenario: Borradores legales en revisión
- **WHEN** se preparan términos o privacidad para las páginas públicas
- **THEN** el sistema SHALL ofrecerlos en `/terminos` y `/privacidad`, describir Inventra y usar los datos de contacto configurados en el sitio

#### Scenario: Publicar contenido legal
- **WHEN** se publican las páginas genéricas de términos y privacidad
- **THEN** SHALL estar accesibles con o sin sesión, enlazadas desde el footer y SHALL NOT afirmar prácticas operativas, garantías o detalles de terceros que no estén verificados

### Requirement: El registro público general permanece cerrado
La aplicación SHALL permitir altas nuevas únicamente mediante una invitación válida, y SHALL conservar el onboarding existente de cuentas autorizadas sin empresa conforme a `acceso-y-membresias`.

#### Scenario: Visitante intenta registrarse sin invitación
- **WHEN** una persona no autenticada intenta crear una cuenta sin un token de invitación válido
- **THEN** el sistema SHALL rechazar el alta y SHALL NOT exponer un formulario de registro general

#### Scenario: Cuenta autorizada sin empresa
- **WHEN** una persona con cuenta válida inicia sesión sin membresía activa
- **THEN** el sistema SHALL conservar el flujo existente de selección o creación de empresa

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

### Requirement: Administradores invitan trabajadores dentro de su empresa
El sistema SHALL permitir a una persona con permiso `INVITE_USER` crear invitaciones ligadas a su empresa activa y a un rol predefinido concedible, sin otorgar `super_admin`.

#### Scenario: Administrador invita a un trabajador
- **WHEN** un administrador con empresa activa solicita una invitación para un correo y rol permitidos
- **THEN** el sistema SHALL crear un token de un solo uso con vencimiento de siete días, guardar solo su hash y enviar el enlace al correo invitado

#### Scenario: Usuario sin permiso intenta invitar
- **WHEN** una persona sin `INVITE_USER` solicita crear una invitación o usa una empresa distinta a su membresía activa
- **THEN** el servidor SHALL denegar la solicitud sin crear una invitación ni revelar datos de otra empresa

#### Scenario: Persona nueva acepta una invitación
- **WHEN** una persona presenta una invitación vigente no consumida y completa los campos de cuenta requeridos
- **THEN** el sistema SHALL crear su cuenta y membresía para la empresa y rol incluidos en la invitación en una única operación atómica

#### Scenario: Cuenta existente acepta una invitación
- **WHEN** una cuenta autenticada acepta una invitación cuyo correo normalizado coincide con el de la cuenta
- **THEN** el sistema SHALL crear la membresía de esa empresa con el rol invitado sin alterar sus credenciales ni membresías existentes

#### Scenario: Invitación inválida, vencida, consumida o de otro correo
- **WHEN** se intenta aceptar una invitación inválida, vencida, previamente consumida o ligada a otro correo autenticado
- **THEN** el sistema SHALL rechazarla y SHALL NOT crear ni modificar cuentas o membresías

#### Scenario: Reinvitar al mismo correo
- **WHEN** un administrador crea una invitación nueva para el mismo correo y empresa
- **THEN** el sistema SHALL invalidar invitaciones pendientes anteriores de ese correo y empresa antes de emitir el nuevo enlace

### Requirement: Los controles de autorización no implican permisos configurables
La aplicación SHALL mantener el modelo de autorización vigente hasta que un cambio explícito apruebe otro modelo. La interfaz y documentación SHALL NOT anunciar configuración de permisos no disponible o no aprobada, ni degradar las restricciones existentes.

#### Scenario: Documentación promete cambiar permisos
- **WHEN** la documentación anuncia permisos configurables que no forman parte del alcance aprobado
- **THEN** la promesa SHALL retirarse o corregirse y los roles/permisos existentes SHALL permanecer sin cambios

#### Scenario: Acceso a operaciones restringidas
- **WHEN** un usuario carece del permiso vigente para una operación
- **THEN** el servidor SHALL denegarla independientemente de que el control se oculte o muestre en la interfaz

### Requirement: Los filtros de reportes no aceptan identificadores arbitrarios como selección visible
El sistema SHALL conservar los filtros de reporte ya aprobados y presentar selectores de producto y almacén basados en opciones legibles y autorizadas del tenant activo, validar la selección en servidor y limitar consultas y exportaciones al mismo tenant.

#### Scenario: Selección de almacén en reporte
- **WHEN** una persona selecciona un almacén para un reporte
- **THEN** el selector SHALL ofrecer únicamente almacenes del tenant activo y el servidor SHALL validar pertenencia antes de consultar o exportar

#### Scenario: Parámetro manipulado de otro tenant
- **WHEN** una solicitud contiene un identificador de almacén que no pertenece al tenant activo
- **THEN** el servidor SHALL rechazarlo o tratarlo como filtro inválido sin revelar datos del otro tenant

#### Scenario: Selección de producto en reporte
- **WHEN** una persona filtra un reporte por producto
- **THEN** el selector SHALL ofrecer opciones legibles del tenant activo sin exigir que la persona conozca un UUID, y el servidor SHALL validar la pertenencia

### Requirement: Cierre de sesión confirmado

La interfaz MUST esperar la respuesta exitosa del servidor antes de llevar a la persona a inicio de sesión. Ante fallo, MUST informar que el cierre no pudo completarse y permitir reintentar.

#### Scenario: El servidor rechaza el cierre

- **WHEN** la solicitud de cierre de sesión falla
- **THEN** la persona se queda en el espacio actual, recibe un aviso y puede volver a solicitar el cierre desde el menú

#### Scenario: El servidor confirma el cierre

- **WHEN** el servidor responde con éxito y retira la cookie de sesión
- **THEN** la interfaz limpia los datos consultados y muestra el inicio de sesión

### Requirement: Seguimiento y envío recuperable de invitaciones

Usuarios SHALL ofrecer la consulta paginada y el envío de invitaciones a quienes tengan permiso de invitación en la empresa activa. La consulta MUST excluir datos de otras empresas y secretos de autenticación. La demo SHALL omitir ambos controles.

#### Scenario: Consultar el estado de una invitación

- **WHEN** una persona autorizada abre Invitaciones
- **THEN** la página SHALL mostrar correo, rol, estado y fecha correspondiente. Una invitación sin aceptación ni anulación SHALL mostrarse como pendiente mientras su vencimiento sea futuro, y como vencida desde la fecha de vencimiento
- **AND** las invitaciones aceptadas o anuladas conservan ese estado aunque haya pasado su fecha de vencimiento. Los resultados SHALL paginarse en orden estable

#### Scenario: Perfil sin permiso o sesión demo

- **WHEN** un perfil carece de permiso para invitar o se encuentra en la demo
- **THEN** la página MUST omitir el envío y la consulta de invitaciones, incluso al abrir su enlace directamente

#### Scenario: Envío fallido y recuperación

- **WHEN** falla el envío al confirmar la invitación
- **THEN** la hoja SHALL mostrar el error, conservar el correo y el rol, y permitir reintentar con teclado
- **AND** tras un envío confirmado, la interfaz SHALL mostrar la primera página de invitaciones con el nuevo registro

### Requirement: Aceptación recuperable de invitaciones

La ficha SHALL distinguir el rechazo de un enlace y los fallos temporales de verificación. SHALL comprobar la sesión vigente, conservar el enlace al cambiar de cuenta y presentar los fallos de aceptación sin descartar los datos editados.

#### Scenario: La verificación falla temporalmente

- **WHEN** la lectura de la invitación o de la sesión falla temporalmente
- **THEN** la ficha SHALL ofrecer un reintento del mismo enlace y conservar el foco de quien usa el teclado durante la espera
- **AND** una respuesta de enlace inválido SHALL ofrecer volver al inicio de sesión y orientar a solicitar un nuevo enlace

#### Scenario: El enlace se abrió con otra cuenta

- **WHEN** la cuenta activa corresponde a un correo distinto del invitado o a una demo
- **THEN** la ficha SHALL ofrecer cerrar esa sesión y regresar al mismo enlace. Según el correo invitado, SHALL permitir iniciar sesión con esa cuenta o completar su alta

#### Scenario: Falla la aceptación o cambia el enlace

- **WHEN** el servidor rechaza una aceptación mientras se muestra el formulario
- **THEN** el error SHALL aparecer junto a la acción y la ficha SHALL conservar el borrador para el siguiente intento
- **AND** si la persona abre otro enlace, solo se deben mostrar y enviar los datos de la nueva invitación
