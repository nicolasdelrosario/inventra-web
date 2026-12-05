# Access and Membership Specification

## Purpose

Definir el contrato verificable de autorización, sesiones y membresías seguras para proteger las operaciones de cuenta y de cada empresa.

## Requirements

### Requirement: Autorización de servidor según permisos

El sistema MUST aplicar autorización en servidor a cada operación protegida usando la matriz vigente de roles y permisos, denegar por defecto cuando no exista permiso y no inferir autorizaciones de la interfaz cliente.

#### Scenario: Usuario sin permiso intenta una operación

- **WHEN** una sesión autenticada sin el permiso correspondiente solicita una operación protegida
- **THEN** el servidor la rechaza sin ejecutar cambios ni revelar datos protegidos

#### Scenario: Usuario autenticado abre una página restringida

- **WHEN** una sesión válida del espacio abre una página sin contar con el permiso requerido
- **THEN** la interfaz explica la restricción y da acceso al Resumen del mismo espacio

### Requirement: Respuestas sin secretos
El sistema MUST limitar las respuestas de autenticación y membresías a los campos necesarios y MUST NOT exponer hashes de contraseña, tokens de recuperación ni otros secretos de autenticación.

#### Scenario: Crear o actualizar una membresía
- **WHEN** una operación de membresía finaliza
- **THEN** la respuesta contiene solo datos permitidos de perfil y membresía, nunca hashes ni tokens

### Requirement: Separación entre perfil y membresía
El sistema MUST tratar la membresía (rol y estado dentro de una empresa) separadamente del perfil global de la cuenta; una operación de membresía MUST NOT cambiar contraseña, nombre o datos globales salvo mediante una operación de perfil expresamente autorizada.

#### Scenario: Cambiar rol o estado de membresía
- **WHEN** un administrador cambia el rol o estado de una persona en una empresa
- **THEN** solo cambia esa membresía y el perfil global permanece intacto

### Requirement: Validación de sesión y alcance
El sistema MUST validar en cada solicitud autenticada de API y SSR que la cuenta está activa y que la versión de sesión del JWT coincide con la versión vigente persistida. Las operaciones del espacio de trabajo MUST además verificar en la base de datos que la empresa y la membresía están activas, y comprobar el rol vigente.

#### Scenario: Cuenta sin empresa completa onboarding
- **WHEN** una cuenta autenticada y activa aún no tiene membresía activa
- **THEN** puede crear una empresa y listar las empresas propias, pero no acceder a operaciones de workspace o inventario

#### Scenario: Operaciones de cuenta sin empresa previamente activa
- **WHEN** una cuenta válida solicita crear empresa, listar sus empresas, seleccionar una empresa o cerrar sesión
- **THEN** el servidor MUST admitir la operación sin exigir una membresía activa previamente seleccionada y aplicar las condiciones propias de la operación

#### Scenario: Selección entre varias empresas
- **WHEN** una cuenta autenticada tiene varias membresías
- **THEN** puede listar empresas con membresía y empresa activas y seleccionar solo una de ellas, sin requerir rol de workspace para listar o seleccionar

#### Scenario: Cuenta desactivada
- **WHEN** la cuenta se desactiva y presenta un JWT todavía vigente
- **THEN** se rechazan tanto las operaciones de cuenta como las de workspace, incluidos onboarding y listado de empresas

#### Scenario: Membresía revocada con JWT todavía vigente
- **WHEN** una membresía se desactiva o elimina y se presenta su JWT anterior en una operación de workspace
- **THEN** API y páginas protegidas rechazan el acceso a esa empresa, aunque el acceso de cuenta sin empresa siga disponible si la cuenta permanece activa

#### Scenario: JWT previo a un restablecimiento de contraseña
- **WHEN** se presenta en API o SSR un JWT emitido antes de que el usuario restableciera su contraseña
- **THEN** el servidor lo rechaza por versión de sesión obsoleta, mientras un inicio de sesión posterior emite la versión vigente y permite el acceso sujeto a membresía y rol actuales

### Requirement: Protección frente a cambios de privilegios críticos
El sistema MUST impedir cambios que dejen a la empresa activa sin administradores. El conteo MUST incluir únicamente las membresías activas ADMIN y SUPER_ADMIN de cuentas activas en esa empresa. Ambos roles son equivalentes para el conteo, dentro de la matriz vigente y sin conceder alcance global.

#### Scenario: Intento de remover el último administrador
- **WHEN** se solicita cambiar el rol, desactivar o eliminar la última membresía administradora activa de una cuenta activa
- **THEN** se rechaza el cambio que dejaría cero membresías ADMIN/SUPER_ADMIN activas en esa empresa

#### Scenario: Verificación concurrente de cambios de privilegios
- **WHEN** se comprueba si una operación de membresía puede eliminar, desactivar o degradar un administrador activo
- **THEN** la comprobación MUST ocurrir dentro de una transacción que bloquee la fila de la empresa y relea al actor después de adquirir el bloqueo

#### Scenario: Concesión de permisos
- **WHEN** se concede un rol al crear una membresía o se cambia un rol asignado
- **THEN** el servidor MUST comparar los conjuntos efectivos de permisos y rechazar la concesión de cualquier permiso que el actor no tenga en la empresa activa, independientemente del nombre u orden del rol

#### Scenario: Permisos por operación de membresía
- **WHEN** se crea una membresía mediante `POST CREATE_USER`, se modifica producto-proveedor, variante/opción o se hace PATCH de rol/estado
- **THEN** se exige respectivamente el conjunto actual de permisos para creación de usuario, `READ_PRODUCT` o `UPDATE_PRODUCT`, `VARIANT`, o los permisos correspondientes únicamente a cada cambio efectivo; no se agrega mutación de permisos/roles

#### Scenario: PATCH de membresía no edita perfil global
- **WHEN** se actualiza una membresía mediante PATCH
- **THEN** solo se aceptan rol y estado; campos de perfil global quedan fuera de esta API y de este cambio

### Requirement: Sesiones tras restablecimiento de contraseña
El sistema MUST invalidar las sesiones autenticadas existentes tras un restablecimiento exitoso de contraseña, o aplicar otro mecanismo de revocación explícitamente documentado y verificable.

#### Scenario: Contraseña restablecida
- **WHEN** se completa un cambio de contraseña mediante recuperación
- **THEN** las sesiones previas ya no autorizan solicitudes protegidas

### Requirement: Integridad de valores de opciones de variantes
El sistema MUST impedir eliminar o modificar de forma que deje huérfana una variante cualquier valor de opción que esté referenciado por una variante. Cada variante MUST tener como máximo un valor para cada opción aplicable; una variante solo podrá asociar valores pertenecientes a opciones distintas y al producto correspondiente. Estas comprobaciones MUST aplicarse en el servidor y dentro del tenant activo.

#### Scenario: Eliminar valor referenciado
- **WHEN** un usuario autorizado intenta eliminar un valor de opción asociado a una o más variantes
- **THEN** el sistema rechaza la eliminación y conserva las asociaciones existentes

#### Scenario: Asociar dos valores de una opción a una variante
- **WHEN** se crea o actualiza una variante con más de un valor para la misma opción
- **THEN** el sistema rechaza la mutación y no persiste asociaciones parciales

#### Scenario: Referencia a opción de otro producto o tenant
- **WHEN** una mutación intenta asociar un valor de opción ajeno al producto o tenant activo
- **THEN** el sistema la rechaza sin cambiar la variante ni sus valores

### Requirement: Acceso demo aislado sin credenciales compartidas
El sistema MUST NOT publicar credenciales fijas de una cuenta de demostración. El acceso demo público MUST utilizar exclusivamente espacios temporales aislados y MUST NOT autorizar cuentas o empresas reales.

#### Scenario: Visitante inicia demo
- **WHEN** un visitante no autenticado solicita iniciar una demostración
- **THEN** recibe una sesión temporal aislada sin credenciales compartidas ni acceso a datos reales

#### Scenario: Página pública de demo
- **WHEN** un visitante no autenticado solicita la página pública de demostración
- **THEN** no recibe credenciales fijas y puede iniciar una demo aislada o recibe un error seguro si no está disponible

#### Scenario: Demo intenta modificar una cuenta
- **WHEN** una sesión demo intenta cambiar credenciales, invitar usuarios o iniciar una acción externa
- **THEN** el servidor rechaza la operación sin cambiar cuentas ni producir efectos externos

### Requirement: Registro técnico seguro de errores de API

El manejador compartido MUST registrar fallos internos de API con el código, el método y la ruta registrada. El registro MUST excluir el cuerpo, los encabezados, los valores de URL y la excepción original.

#### Scenario: Petición rechazada por validación

- **WHEN** el servidor detecta un cuerpo inválido
- **THEN** responde con el error de validación y el manejador no vuelca la petición al registro

#### Scenario: Excepción durante una operación

- **WHEN** una operación falla con una excepción inesperada que contiene datos sensibles
- **THEN** responde con un error genérico y registra solo los metadatos de diagnóstico permitidos

### Requirement: Transporte seguro de la cookie de sesión

El inicio de sesión, el cambio de empresa y el inicio de la demo MUST emitir cookies de sesión `HttpOnly` con `SameSite=Lax` y ruta raíz. La cookie MUST usar `Secure` en producción, sobre HTTPS o al activar `COOKIE_SECURE`.

#### Scenario: Desarrollo local por HTTP

- **WHEN** el entorno de desarrollo recibe una solicitud HTTP y `COOKIE_SECURE` es `false`
- **THEN** la cookie conserva `HttpOnly` y se puede usar sobre HTTP local

#### Scenario: Emisión o renovación en producción

- **WHEN** el entorno de producción inicia o renueva una sesión
- **THEN** la cookie incluye `Secure`, independientemente del valor de `COOKIE_SECURE`

### Requirement: Baja atómica de membresías

La API MUST validar el permiso, la empresa y todas las membresías de la selección antes de quitar el lote. SHALL comprobar la cantidad de administradores activos restantes bajo el bloqueo de la empresa y registrar una baja de auditoría por membresía en la misma transacción.

#### Scenario: Quitar la última administración activa

- **WHEN** la selección quitaría a todos los administradores activos de cuentas activas de la empresa
- **THEN** el servidor MUST conservar todas las membresías de la selección y el diálogo SHALL anunciar el impedimento.

#### Scenario: Una membresía de la selección ya no está disponible

- **WHEN** una persona confirma una selección que contiene una membresía ausente de la empresa activa
- **THEN** el servidor SHALL devolver `409` sin aplicar ninguna baja. El diálogo SHALL ofrecer actualizar la lista y conservar las marcas que sigan visibles.

#### Scenario: Bajas concurrentes o fallo de auditoría

- **WHEN** dos bajas de la misma empresa compiten o falla la auditoría de una baja
- **THEN** cada transacción SHALL volver a validar al actor y la selección bajo el bloqueo de empresa. Un rechazo o un fallo de auditoría SHALL revertir la operación completa.

#### Scenario: Acción visible según permiso

- **WHEN** se muestra la lista de miembros
- **THEN** solo un rol con permiso de baja SHALL tener acceso a la acción. La confirmación SHALL explicar que se retira la membresía de esta empresa y se conservan la cuenta y las demás membresías.

### Requirement: Verificar el estado de la sesión antes de navegar

La interfaz SHALL cambiar de pantalla después de verificar la confirmación de la operación y la sesión actual. La verificación MUST usar una consulta sin caché.

#### Scenario: No se aplicó la sesión de la empresa solicitada

- **WHEN** el cambio obtiene una respuesta inesperada o todavía se confirma otra empresa, cuenta o rol
- **THEN** la pantalla SHALL permanecer disponible con un mensaje recuperable
- **AND** si la persona conserva el foco en la empresa elegida, SHALL poder reintentar desde el mismo botón

#### Scenario: El cierre no se puede confirmar

- **WHEN** el cierre obtiene una respuesta inesperada o la consulta aún confirma una sesión activa
- **THEN** la interfaz SHALL informar que no puede confirmar el cierre y SHALL permitir reintentar
