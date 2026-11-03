# recuperacion-contrasena Specification

## Purpose

Definir los requisitos verificables para solicitar y completar la recuperación segura de contraseñas.

## Requirements

### Requirement: Respuesta genérica de solicitud
El sistema MUST responder de forma indistinguible para direcciones registradas y no registradas y MUST NOT revelar la existencia de una cuenta mediante mensaje, estado o datos de respuesta. El mensaje MUST NOT afirmar que se envió o entregó correo.

#### Scenario: Solicitud con correo no registrado
- **WHEN** se solicita recuperar una dirección sin cuenta
- **THEN** la respuesta pública es equivalente a la de una dirección registrada y no revela su existencia

### Requirement: Entrega privada del enlace
Para una cuenta elegible, el sistema MUST enviar el enlace de recuperación al correo asociado a la cuenta mediante el canal de entrega configurado y MUST NOT incluir el token en la respuesta pública ni en logs accesibles al usuario. La respuesta pública MUST permanecer genérica tanto si la cuenta existe como si falla la entrega; el fallo MUST registrarse internamente sin incluir el token ni otros secretos. Este requisito no presupone verificación adicional del correo.

#### Scenario: Solicitud para cuenta existente
- **WHEN** un usuario solicita recuperación para una cuenta existente
- **THEN** el sistema intenta entregar un enlace al correo asociado a la cuenta y la respuesta pública no contiene el token ni afirma que la entrega fue efectiva

#### Scenario: Falla el proveedor de correo
- **WHEN** el proveedor no puede entregar el enlace solicitado para una cuenta existente
- **THEN** la respuesta pública sigue siendo genérica e indistinguible de una solicitud para una cuenta inexistente y el fallo se registra internamente sin token ni secretos

### Requirement: Token de recuperación seguro
El sistema MUST generar tokens impredecibles, almacenar solo una representación criptográfica no reversible del token, asociar expiración y aceptar únicamente tokens vigentes.

#### Scenario: Token vencido o alterado
- **WHEN** se intenta restablecer contraseña con un token vencido, alterado o desconocido
- **THEN** el sistema rechaza el intento sin cambiar la contraseña

### Requirement: Páginas de recuperación privadas
Las páginas MUST permitir solicitar y completar recuperación sin sesión. El token de reset MUST retirarse del URL antes de renderizar contenido, permanecer en una cookie HttpOnly SameSite=Lax de corta duración y MUST NOT serializarse en HTML, React props ni JavaScript. El redirect puede conservar solo un marcador no secreto que distinga refresh/handoff de una visita sin token. La cookie MUST mantenerse para refresh/reintento y limpiarse al completar, expirar o recibir un parámetro token vacío/ambiguo o una visita sin marcador. El POST de la página MUST ser same-origin, validar `Origin` contra el origen canónico y usar el rate limiter/IP confiable de reset; el endpoint API público existente conserva su contrato token-body. La página MUST establecer `Referrer-Policy: no-referrer`, `Cache-Control: no-store` y `noindex`. Las rutas exactas de recuperación MUST permanecer accesibles aunque exista una cookie de sesión.

#### Scenario: Abrir enlace de reset
- **WHEN** se abre un enlace de recuperación con token
- **THEN** el navegador redirige a una URL limpia, conserva el token solo para completar el POST de reset y no lo envía como referrer

#### Scenario: Solicitud de reset same-site
- **WHEN** se completa el formulario desde la página de reset
- **THEN** el servidor valida el origen, obtiene el token desde cookie HttpOnly, ejecuta el rate limit por IP y no expone el token en HTML ni JavaScript

#### Scenario: Reintento o refresh
- **WHEN** la página se actualiza o una contraseña no supera la validación
- **THEN** la cookie permanece disponible sin volver a poner el token en el URL

#### Scenario: Cookie de sesión presente
- **WHEN** se abre una página de solicitud o reset con una cookie de sesión
- **THEN** la página de recuperación permanece accesible sin cambiar los redirects de otras rutas públicas

### Requirement: Consumo atómico y de un solo uso
El sistema MUST consumir cada token de recuperación de forma atómica junto con el cambio de contraseña y MUST permitirlo una sola vez incluso ante solicitudes concurrentes.

#### Scenario: Reutilización concurrente o posterior
- **WHEN** se presentan dos solicitudes para consumir el mismo token
- **THEN** como máximo una cambia la contraseña y las siguientes son rechazadas

### Requirement: Mitigación del abuso
El sistema MUST limitar solicitudes y validaciones de recuperación para reducir automatización y abuso, sin crear una diferencia observable que permita enumerar cuentas.

El sistema MUST aceptar como máximo 5 solicitudes por cuenta y 20 solicitudes por dirección IP en cada ventana de 15 minutos. La respuesta pública MUST ser genérica tanto al alcanzar cualquiera de esos límites como cuando no se alcanza.

Las solicitudes MUST aceptar como máximo 5 eventos por cuenta y 20 por IP en cada ventana móvil de 15 minutos. Cada validación de token/contraseña MUST además aceptar como máximo 20 eventos por IP en una ventana móvil de 15 minutos, en un bucket separado de las solicitudes. Estos límites MUST evaluarse compartidos por todas las instancias mediante PostgreSQL; el reloj MUST obtenerse de PostgreSQL después de adquirir los advisory locks y la decisión MUST serializarse ante solicitudes concurrentes con orden determinista de locks. Las claves MUST derivarse con HMAC de email normalizado o IP, sin persistir esos identificadores en claro. Solicitudes para cuentas inexistentes MUST contar de igual forma. Los eventos por clave MUST mantenerse acotados a su límite: al alcanzar el límite no se agregan filas adicionales para esa clave; aun cuando una dimensión niegue la operación, una dimensión diferente que aún esté bajo su límite MUST contar el intento. Los eventos vencidos MUST eliminarse. Un error del limitador MUST fallar cerrado con respuesta genérica.

#### Scenario: Límite por cuenta
- **WHEN** se solicita recuperación más de 5 veces para la misma cuenta durante 15 minutos
- **THEN** se limita el envío y la respuesta pública sigue siendo genérica, sin revelar si la dirección está registrada ni qué límite se alcanzó

#### Scenario: Límite por IP
- **WHEN** se solicitan más de 20 recuperaciones desde la misma dirección IP durante 15 minutos
- **THEN** se limita el envío y la respuesta pública sigue siendo genérica, sin revelar si alguna dirección está registrada ni qué límite se alcanzó

#### Scenario: Límite por validaciones de recuperación
- **WHEN** se intenta validar un token más de 20 veces desde una IP confiable durante 15 minutos
- **THEN** los intentos se rechazan con el mismo mensaje genérico de token inválido y no se ejecuta el hash de contraseña después de alcanzar el límite

### Requirement: Configuración segura de SMTP
El sistema MUST permitir configurar el envío de correo mediante SMTP con variables de entorno, MUST exigir TLS con validación de certificado y timeouts de conexión, y MUST NOT guardar credenciales en el repositorio ni exponerlas en respuestas o logs. El origen del enlace MUST proceder de una configuración canónica confiable, nunca del encabezado Host. La entrega MUST programarse después de la respuesta dentro del ciclo de vida del Route Handler de Next.js, sin promesas detached.

#### Scenario: SMTP configurado por entorno
- **WHEN** el sistema se configura para entregar enlaces de recuperación
- **THEN** utiliza las variables de entorno SMTP y las credenciales no se incluyen en archivos versionados, respuestas públicas ni logs

### Requirement: Sin verificación adicional del correo
El sistema MUST enviar el enlace al correo asociado a la cuenta sin exigir una verificación adicional de ese correo como condición de recuperación.

#### Scenario: Cuenta sin estado de verificación adicional
- **WHEN** una cuenta solicita recuperación desde su correo asociado
- **THEN** el sistema intenta enviar el enlace sin requerir otro atributo o paso de verificación de correo

### Requirement: Dirección IP desde ingreso confiable
La aplicación MUST aceptar una dirección IP para rate limiting solo desde un encabezado explícitamente configurado para el proxy de ingreso. El proxy MUST sobrescribir ese encabezado con un valor IP literal único; valores malformados o multi-valor MUST rechazarse. El despliegue MUST impedir el acceso directo que eluda al proxy. Si la configuración o el valor IP falta o no es válido, la solicitud de recuperación MUST fallar cerrada con la respuesta pública genérica y MUST NOT enviar correo; la validación de token MUST fallar con el mensaje genérico de token inválido.

#### Scenario: IP de proxy ausente o inválida
- **WHEN** el encabezado de IP de proxy confiable no está configurado o contiene un valor ausente/no-IP
- **THEN** no se inicia el flujo de recuperación ni se confía en encabezados de cliente alternativos, y la respuesta permanece genérica

### Requirement: Revocación de sesiones tras recuperación
Tras un restablecimiento exitoso, el sistema MUST incrementar la versión de sesión persistida del usuario en la misma transacción que cambia la contraseña y consume el token. Todos los JWT emitidos antes del incremento MUST ser rechazados en API y SSR; los emisores MUST incluir la versión actual y los validadores MUST compararla con DB. La versión no sustituye la validación vigente de empresa, membresía ni rol.

#### Scenario: Recuperación completada
- **WHEN** el token se consume y la contraseña cambia
- **THEN** API y SSR rechazan JWT con versión anterior y un nuevo inicio de sesión emite JWT con la versión actual, sujeto a empresa y membresía vigentes

#### Scenario: Sesión de cuenta sin workspace
- **WHEN** una cuenta autenticada no tiene una empresa activa con membresía vigente
- **THEN** las operaciones de cuenta como consultar la sesión y listar empresas siguen disponibles, mientras los endpoints de workspace deniegan el acceso

#### Scenario: Empresa o membresía deja de estar vigente
- **WHEN** se desactiva la empresa activa o la membresía que respaldaba un JWT
- **THEN** la resolución de sesión elimina el contexto de workspace y los endpoints de workspace deniegan la operación, sin impedir las operaciones autenticadas de cuenta
