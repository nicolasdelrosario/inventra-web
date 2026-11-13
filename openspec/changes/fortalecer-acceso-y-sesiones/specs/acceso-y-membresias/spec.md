## MODIFIED Requirements

### Requirement: Validación de sesión y alcance
El sistema MUST validar en cada solicitud autenticada de API y SSR que la cuenta está activa y que la versión de sesión del JWT coincide con la versión vigente persistida. Las operaciones de cuenta que no requieren empresa activa —incluidos onboarding/crear empresa, listar empresas propias, seleccionar empresa y logout— MUST aceptar una cuenta válida sin membresía activa. Las operaciones del espacio de trabajo MUST además validar desde la base de datos empresa activa, membresía activa y rol vigente. La versión de sesión MUST NOT sustituir estas lecturas de empresa, membresía o rol. Las rutas de acceso autenticado MUST redirigir de forma coherente: una cookie inválida o revocada no MUST crear un ciclo entre login y dashboard y MUST tratarse como sesión no autenticada.

#### Scenario: Cuenta sin empresa completa onboarding
- **WHEN** una cuenta autenticada y activa aún no tiene membresía activa
- **THEN** puede crear una empresa y listar las empresas propias, pero no acceder a operaciones de workspace o inventario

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

#### Scenario: Cookie revocada al navegar entre login y dashboard
- **WHEN** el navegador presenta una cookie cuya sesión ya no es válida al visitar login o dashboard
- **THEN** se elimina o ignora esa cookie y la navegación termina en una página coherente sin redirección circular

## ADDED Requirements

### Requirement: Navegación de auditoría coherente con autorización
El sistema MUST limitar la consulta de auditoría a los roles administradores definidos en la especificación de auditoría y MUST mantener coherentes los permisos, la navegación y la respuesta de la página para los demás roles.

#### Scenario: Manager intenta acceder a auditoría
- **WHEN** un usuario Manager consulta la navegación o solicita la página de auditoría
- **THEN** el sistema no ofrece el acceso como autorizado, rechaza la consulta sin revelar eventos y responde sin un error inesperado de página

#### Scenario: Administrador consulta auditoría
- **WHEN** un administrador autorizado consulta la auditoría de su empresa
- **THEN** el sistema permite consultar sus eventos conforme a la especificación vigente

### Requirement: Protección contra abuso de autenticación
El sistema MUST aplicar controles compartidos y coordinados ante intentos repetidos de login y registro si este se habilita. El login MUST permitir como máximo 5 fallos por email normalizado e IP y 50 fallos por IP dentro de ventanas móviles de 15 minutos. El registro MUST permitir como máximo 5 intentos por IP dentro de una ventana móvil de una hora si se habilita. Un login correcto MUST NOT reiniciar contadores; solicitudes rechazadas por cuota MUST NOT extender ventanas. Al superar límites, el sistema MUST responder 429 con `Retry-After` y un mensaje que no revele si existe la cuenta. Los contadores MUST almacenarse de forma compartida y coordinarse entre instancias. El sistema MUST NOT confiar en headers de IP no configurados explícitamente como origen confiable.

#### Scenario: Intentos repetidos de autenticación
- **WHEN** una cuenta+IP supera 5 fallos o una IP supera 50 fallos en 15 minutos
- **THEN** el login responde 429 con `Retry-After`, sin revelar si la cuenta existe y sin extender la ventana por la solicitud rechazada

#### Scenario: Registro repetido
- **WHEN** el registro está habilitado y una IP supera 5 intentos en una hora
- **THEN** el sistema limita coordinadamente esas solicitudes sin crear cuentas duplicadas ni filtrar información de cuentas existentes

#### Scenario: Login correcto no reinicia fallos
- **WHEN** un login correcto ocurre después de fallos previos para la misma identidad e IP
- **THEN** el contador de fallos permanece y sigue limitando intentos posteriores dentro de la ventana

#### Scenario: Registro público cerrado
- **WHEN** una persona no autenticada solicita crear una cuenta públicamente
- **THEN** el sistema rechaza la solicitud porque el registro público permanece deshabilitado

### Requirement: Acceso público a demostración sin credenciales expuestas
El sistema MUST NOT publicar credenciales fijas de una cuenta de demostración ni permitir que la página pública las revele. El acceso demo público MUST permanecer desactivado o aislado de forma segura hasta que se apruebe un mecanismo que no exponga credenciales ni datos de usuarios reales.

#### Scenario: Visitante abre la página demo
- **WHEN** un visitante no autenticado solicita la página pública de demostración
- **THEN** no recibe credenciales fijas, y la página comunica que el acceso no está disponible o presenta únicamente un mecanismo seguro aprobado

### Requirement: Identidad de email y duplicados
El sistema MUST normalizar y comparar emails sin distinguir mayúsculas en creación, login y recuperación. Si se importan cuentas existentes, MUST auditarse una copia aprobada antes de añadir unicidad normalizada. No se MUST fusionar ni eliminar cuentas automáticamente. Ante una colisión, la consulta MUST fallar genéricamente sin elegir ni cambiar cuenta. Con base vacía sin importación, no se requiere auditoría histórica.

#### Scenario: Emails que solo difieren en mayúsculas
- **WHEN** se intenta crear o autenticar una cuenta con un email que difiere solo en mayúsculas respecto de otro registro
- **THEN** se busca la identidad sin distinguir mayúsculas en esos flujos y las nuevas cuentas guardan el email normalizado

#### Scenario: Duplicados preexistentes
- **WHEN** se detectan cuentas preexistentes que colisionarían bajo la política elegida
- **THEN** no se ejecuta migración destructiva ni fusión automática y el caso se resuelve según un plan aprobado antes del despliegue

#### Scenario: Base nueva sin importación de cuentas
- **WHEN** el despliegue inicia sobre una base vacía sin importar cuentas existentes
- **THEN** no se requiere una auditoría de colisiones históricas antes del despliegue

#### Scenario: Identidad ambigua por colisión existente
- **WHEN** login o recuperación encuentra más de una cuenta para el mismo email normalizado
- **THEN** la operación falla de forma genérica y no selecciona, modifica ni fusiona cuentas
