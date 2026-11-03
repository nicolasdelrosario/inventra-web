## Why

El flujo actual genera y almacena un token de recuperación, pero no entrega un enlace al usuario: el controlador descarta el token y el servicio solo contiene un comentario de envío futuro. Se necesita completar el recorrido de forma segura sin revelar si una cuenta existe.

## What Changes

- Intentar enviar el enlace de recuperación después de responder mediante Next `after()` y SMTP configurable por entorno, con origen canónico, TLS estricto y timeouts, sin guardar credenciales en el repositorio. La entrega es best-effort y requiere un host que soporte el ciclo de vida/waitUntil de `after()`; no se afirma que funcione en todo host.
- Mantener token aleatorio de un solo uso, persistir solo su hash, expirar y consumirlo atómicamente.
- Proveer páginas públicas de solicitud/restablecimiento; limpiar el token del URL antes de renderizar la página y proteger el reset contra caché, referrer e indexación.
- Generar enlaces solo desde APP_URL HTTPS sin credenciales ni query/fragment; permitir HTTP únicamente en loopback para desarrollo/pruebas.
- Conservar respuestas genéricas ante solicitudes para cuentas existentes, inexistentes, fallos SMTP y del limitador; no afirmar que se entregó correo. Limitar con contadores compartidos PostgreSQL y ventanas móviles a 5 solicitudes por cuenta y 20 por IP, más 20 validaciones de reset por IP en bucket separado, por 15 minutos, serializados y claves HMAC.
- Confiar en IP solo a través de un encabezado configurado que el proxy de ingreso sobrescribe; fallar cerrado genéricamente cuando no haya IP confiable.
- Invalidar sesiones existentes tras el restablecimiento, coordinado con `acceso-y-membresias`.

**Criterios de aceptación:** correo existente y no existente reciben respuesta pública indistinguible que no afirma entrega; un fallo del proveedor tampoco cambia esa respuesta y se registra internamente sin token ni secretos; solo el enlace entregado permite restablecer contraseña dentro del TTL y una única vez; la base de datos no conserva token en claro; solicitudes abusivas y validaciones de reset se limitan; el reset consume el token, cambia contraseña e incrementa `sessionVersion` en una única operación atómica; los JWT previos se rechazan tanto en API como SSR y un login nuevo válido funciona.

**Fuera de alcance:** contratar o cambiar el proveedor SMTP, definir marca/plantilla visual de correo, exigir verificación adicional del correo asociado y rediseñar autenticación general.

## Capabilities

### New Capabilities
- `recuperacion-contrasena`: solicitud, entrega segura y consumo de recuperación de contraseña.

### Modified Capabilities

Ninguna.

## Impact

`src/models/auth/mvc/controller.ts`, `src/models/auth/mvc/service.ts`, páginas de auth, proxy, configuración de entorno, `src/server/db/schema.ts`, integración SMTP y pruebas. El esquema de eventos PostgreSQL de rate limiting y la migración de `sessionVersion` se verificaron en bases desechables y se aplicaron a la base de desarrollo local autorizada. Su despliegue en producción requiere coordinación independiente. No usar Host como origen, no confiar en IP sin proxy explícito ni acceder a bases de datos remotas durante el cambio.
