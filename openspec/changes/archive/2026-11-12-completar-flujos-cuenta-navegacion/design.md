## Context

Ver propuesta y especificación. La persona prestadora es persona natural en Perú; el producto sirve a pymes y sus trabajadores autorizados. Se pueden redactar borradores privados de términos y privacidad con campos pendientes, pero no publicarlos ni vincularlos sin revisión legal. La identidad legal, RUC, contacto, alojamiento y subencargados todavía no están confirmados.

## Goals / Non-Goals

**Goals:** mantener cerrado el registro general, permitir edición personal limitada y habilitar invitaciones seguras por empresa; conservar los límites de navegación y la documentación legal interna.

**Non-Goals:** ofrecer asesoría legal o publicar borradores; habilitar registro público general; permitir editar correo, contraseña, avatar, roles o permisos desde «Mi cuenta»; crear roles configurables; aceptar invitaciones de otra empresa o conceder `super_admin`.

## Decisions

- Tratar el retiro/ocultación como estado seguro de enlaces o controles sin destino aprobado, en vez de crear destinos placebo.
- Guardar términos/privacidad como archivos de borrador en `docs/legal/`, con aviso visible de «No publicar sin revisión legal» y marcadores TODO; no crear rutas ni enlaces públicos.
- No exponer registro general ni una ruta pública de alta; solo una invitación válida autoriza el alta de un trabajador. Se conserva el onboarding actual de cuentas ya autorizadas sin empresa.
- Mantener autorización en servidor como límite de confianza. Selectores de reporte, si se incluyen, muestran etiquetas legibles; su valor se valida contra el tenant en servidor para páginas y exportaciones.
- No crear capability delta separadas: los hallazgos forman una única superficie de navegación y flujos de cuenta.
- «Mi cuenta» obtiene el usuario objetivo exclusivamente de la sesión del servidor y solo actualiza nombre, apellido paterno y apellido materno. La identidad, empresa activa, rol, estado y credenciales no se aceptan desde el cliente.
- Las invitaciones pertenecen a una empresa activa y requieren `INVITE_USER` en esa membresía; los roles ofrecidos son los roles existentes salvo `super_admin`, y el servicio vuelve a validar que el actor pueda conceder el rol.
- Se guarda el hash SHA-256 de un token aleatorio de un solo uso, con vencimiento a los siete días; el token original solo se envía al correo invitado. La creación de una nueva invitación para el mismo correo/empresa invalida invitaciones pendientes anteriores.
- Una persona con cuenta existente debe iniciar sesión con el correo invitado para aceptar. Una persona nueva puede crear su cuenta solo desde una invitación válida, completando nombres, apellidos y contraseña; la aceptación crea la cuenta y membresía en una transacción. Esto es alta por invitación, no registro público.
- Se reutiliza la configuración SMTP y el patrón de URL seguro del correo de recuperación. Si falla el envío, la invitación pendiente se invalida y se informa el error para que el administrador pueda volver a intentarlo.
- La gestión de usuarios sustituye la creación directa con contraseña compartida por «Invitar trabajador»; las operaciones existentes de cambio de rol/estado y desactivación continúan sujetas a sus permisos actuales.

## Risks / Trade-offs

- [Ocultar controles puede reducir descubribilidad de funciones deseadas] → habilitarlos solo al aprobar destino, comportamiento y permisos.
- [El selector de reporte puede mostrar datos de tenant incorrecto si valida solo en cliente] → obtener opciones bajo tenant activo y validar de nuevo en servidor en lectura/exportación.
- [La aceptación de invitaciones podría convertirse en una ruta de alta general] → exigir token vigente ligado a correo/empresa y mantener denegada cualquier alta sin invitación.
- [Un enlace reenviado podría asociar una cuenta ajena] → ligar el token al correo normalizado, exigir autenticación coincidente para cuentas existentes, usar token de un solo uso con vencimiento y guardar únicamente su hash.
- [Invitaciones simultáneas podrían crear membresías duplicadas] → bloquear por empresa/correo y completar consumo de invitación, alta y membresía en una transacción.

## Migration Plan

Agregar la tabla de invitaciones sin modificar ni borrar usuarios o membresías existentes. Desplegar primero el esquema, después la API/correo y finalmente la interfaz. No habilitar altas públicas; rollback mediante deshabilitar las rutas/interfaz de invitaciones y conservar los registros de invitación sin afectar cuentas ya creadas.

## Open Questions

No quedan decisiones bloqueantes para el alcance aprobado. Cambios de email, contraseña, avatar, permisos configurables y publicación legal siguen fuera de alcance; los datos legales y la revisión profesional permanecen pendientes según la propuesta.
