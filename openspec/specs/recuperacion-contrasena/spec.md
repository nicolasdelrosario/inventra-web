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
Las páginas de recuperación MUST estar disponibles con o sin sesión. El sistema MUST retirar el token de la URL antes de renderizar y guardarlo en una cookie HttpOnly SameSite=Lax de corta duración. El token MUST NOT serializarse en HTML, propiedades de React ni JavaScript.

#### Scenario: Abrir enlace de reset
- **WHEN** se abre un enlace de recuperación con token
- **THEN** el navegador redirige a una URL limpia, conserva el token solo para completar el POST de reset y no lo envía como referrer
- **AND** la nueva URL solo puede conservar un marcador no secreto para reconocer el traspaso o la recarga

#### Scenario: Solicitud de reset same-site
- **WHEN** se completa el formulario desde la página de reset
- **THEN** el POST MUST ser del mismo origen y el servidor MUST validar `Origin` contra el origen canónico, obtener el token de la cookie HttpOnly y aplicar el limitador de reset con la IP confiable

#### Scenario: Restablecer desde el endpoint público
- **WHEN** se solicita un restablecimiento desde el endpoint API público existente
- **THEN** el endpoint MUST conservar el contrato que recibe el token en el cuerpo

#### Scenario: Reintento o refresh
- **WHEN** la página se actualiza o una contraseña no supera la validación
- **THEN** la cookie permanece disponible sin volver a poner el token en el URL

#### Scenario: Fin del traspaso de recuperación
- **WHEN** el reset se completa, el token expira, llega un parámetro token vacío o ambiguo, o se visita la página sin token ni marcador
- **THEN** el sistema MUST limpiar la cookie del token

#### Scenario: Respuesta de una página de recuperación
- **WHEN** el sistema sirve una página de recuperación
- **THEN** la respuesta MUST establecer `Referrer-Policy: no-referrer`, `Cache-Control: no-store` y `noindex`

#### Scenario: Cookie de sesión presente
- **WHEN** se abre una página de solicitud o reset con una cookie de sesión
- **THEN** la página de recuperación permanece accesible sin cambiar los redirects de otras rutas públicas

### Requirement: Consumo atómico y de un solo uso
El sistema MUST consumir cada token de recuperación de forma atómica junto con el cambio de contraseña y MUST permitirlo una sola vez incluso ante solicitudes concurrentes.

#### Scenario: Reutilización concurrente o posterior
- **WHEN** se presentan dos solicitudes para consumir el mismo token
- **THEN** como máximo una cambia la contraseña y las siguientes son rechazadas

### Requirement: Mitigación del abuso
El sistema MUST aceptar hasta 5 solicitudes por cuenta y 20 por IP en una ventana móvil de 15 minutos. Las validaciones de token y contraseña MUST tener un límite independiente de 20 por IP en una ventana móvil de 15 minutos. PostgreSQL MUST coordinar los límites entre instancias. La respuesta pública de solicitud MUST ser genérica con independencia de la cuota disponible y de la existencia de la cuenta.

#### Scenario: Límite por cuenta
- **WHEN** se solicita recuperación más de 5 veces para la misma cuenta durante 15 minutos
- **THEN** se limita el envío y la respuesta pública sigue siendo genérica, sin revelar si la dirección está registrada ni qué límite se alcanzó

#### Scenario: Límite por IP
- **WHEN** se solicitan más de 20 recuperaciones desde la misma dirección IP durante 15 minutos
- **THEN** se limita el envío y la respuesta pública sigue siendo genérica, sin revelar si alguna dirección está registrada ni qué límite se alcanzó

#### Scenario: Límite por validaciones de recuperación
- **WHEN** se intenta validar un token más de 20 veces desde una IP confiable durante 15 minutos
- **THEN** los intentos se rechazan con el mismo mensaje genérico de token inválido y no se ejecuta el hash de contraseña después de alcanzar el límite

#### Scenario: Solicitudes o validaciones concurrentes
- **WHEN** una o varias instancias comprueban cuotas de recuperación concurrentemente
- **THEN** el limitador MUST serializar las decisiones en PostgreSQL con advisory locks en orden determinista y tomar la hora de PostgreSQL después de adquirirlos

#### Scenario: Contabilizar un intento y conservar solo eventos vigentes
- **WHEN** el limitador evalúa una solicitud o validación de recuperación
- **THEN** MUST derivar las claves mediante HMAC del email normalizado o IP, sin guardar esos identificadores en claro, y contabilizar cuentas inexistentes igual que las existentes
- **AND** MUST contar el intento en toda clave que conserve cupo aunque otra dimensión lo deniegue, evitar filas adicionales para claves que alcancen el límite y eliminar los eventos vencidos

#### Scenario: Error al evaluar una cuota
- **WHEN** el limitador de recuperación falla
- **THEN** la operación MUST fallar cerrada y la respuesta MUST ser genérica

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
El limitador MUST obtener la IP de un encabezado configurado explícitamente para el proxy de ingreso. El proxy MUST sobrescribirlo con una única IP literal y el despliegue MUST impedir el acceso directo que eluda al proxy. El sistema MUST rechazar valores malformados o múltiples.

#### Scenario: IP de proxy ausente o inválida
- **WHEN** el encabezado de IP de proxy confiable no está configurado o contiene un valor ausente/no-IP
- **THEN** la solicitud MUST fallar cerrada con la respuesta pública genérica, sin enviar correo ni confiar en encabezados alternativos
- **AND** la validación de token MUST fallar con el mensaje genérico de token inválido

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

### Requirement: Estados recuperables del restablecimiento

La interfaz SHALL confirmar el cambio solo al recibir el código de éxito del endpoint web. Los formularios de recuperación SHALL impedir envíos simultáneos y conservar el foco del control activado durante la consulta.

El servidor MUST comprobar la longitud mínima de la contraseña después de recortar los espacios de los extremos.

#### Scenario: El servidor rechaza la contraseña

- **WHEN** la solicitud devuelve 422 por una contraseña inválida
- **THEN** el formulario SHALL pedir una contraseña válida y permitir corregirla con el mismo enlace

#### Scenario: La respuesta de servicio es temporal o inesperada

- **WHEN** falla la conexión, el servidor devuelve un error temporal o no llega una confirmación válida
- **THEN** el formulario SHALL indicar que no se pudo completar la solicitud y permitir reintentar

#### Scenario: El servidor confirma el cambio

- **WHEN** la respuesta contiene la confirmación de restablecimiento
- **THEN** el formulario SHALL anunciar el cambio, vaciar la contraseña e impedir otro envío
