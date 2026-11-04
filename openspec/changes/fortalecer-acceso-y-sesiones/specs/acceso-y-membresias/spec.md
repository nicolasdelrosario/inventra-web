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
El sistema MUST aplicar controles compartidos y coordinados ante intentos repetidos de login y registro. La política de umbrales, ventanas, claves de agrupación, almacenamiento y respuesta observable MUST quedar aprobada antes de implementación; hasta entonces no se prescriben valores numéricos.

#### Scenario: Intentos repetidos de autenticación
- **WHEN** una cuenta o origen supera la política aprobada de intentos de autenticación
- **THEN** las rutas de login aplican el control compartido correspondiente sin exponer si una cuenta existe

#### Scenario: Registro repetido
- **WHEN** se solicitan registros a una frecuencia que excede la política aprobada
- **THEN** el sistema limita coordinadamente esas solicitudes sin crear cuentas duplicadas ni filtrar información de cuentas existentes

### Requirement: Acceso público a demostración sin credenciales expuestas
El sistema MUST NOT publicar credenciales fijas de una cuenta de demostración ni permitir que la página pública las revele. El acceso demo público MUST permanecer desactivado o aislado de forma segura hasta que se apruebe un mecanismo que no exponga credenciales ni datos de usuarios reales.

#### Scenario: Visitante abre la página demo
- **WHEN** un visitante no autenticado solicita la página pública de demostración
- **THEN** no recibe credenciales fijas, y la página comunica que el acceso no está disponible o presenta únicamente un mecanismo seguro aprobado

### Requirement: Identidad de email y duplicados
El sistema MUST aplicar una única política aprobada de identidad de email en creación, inicio de sesión y recuperación, incluyendo el tratamiento de diferencias de mayúsculas. Antes de implementar normalización o restricciones nuevas, MUST decidirse cómo resolver los registros existentes que colisionen; no se MUST eliminar ni fusionar cuentas automáticamente.

#### Scenario: Emails que solo difieren en mayúsculas
- **WHEN** se intenta crear o autenticar una cuenta con un email que difiere solo en mayúsculas respecto de otro registro
- **THEN** se aplica la política de identidad aprobada consistentemente en esos flujos

#### Scenario: Duplicados preexistentes
- **WHEN** se detectan cuentas preexistentes que colisionarían bajo la política elegida
- **THEN** no se ejecuta migración destructiva ni fusión automática y el caso se resuelve según un plan aprobado antes del despliegue
