## Context

`AuthService.forgotPassword` genera token aleatorio, almacena SHA-256 con expiración de una hora y lo retorna; el controlador descarta el token y no hay entrega de correo observada. `resetPassword` busca token/hash/expiración y luego actualiza contraseña sin consumo condicional atómico. La tabla `users` ya tiene los campos de hash y expiración. El destino es el correo asociado a la cuenta; no se observó atributo de verificación. Véase proposal y spec para motivación/requisitos.

## Goals / Non-Goals

**Goals:** Entregar un enlace recuperable sin revelar cuentas, consumir token una sola vez y mantener sus secretos fuera de respuestas/logs.

**Non-Goals:** Cambiar de proveedor SMTP, exigir verificación adicional del correo asociado o diseñar una plantilla visual de marca.

## Decisions

- Generar token aleatorio criptográficamente, guardar solo su hash y vencimiento, y pasar el valor en claro únicamente al componente de entrega. No devolverlo ni registrarlo.
- Consumir token, cambiar contraseña e incrementar `users.session_version` en una transacción: actualizar condicionalmente la fila donde hash coincide y expiración es futura, limpiar token/expiración e incrementar versión; si no se reclama exactamente una fila, rechazar. Todas estas escrituras son atómicas. La alternativa de leer y luego actualizar sin condición permite doble consumo concurrente y no es válida. Este mecanismo depende de la migración aditiva y validadores de `acceso-y-membresias`.
- Mantener respuesta pública genérica ante cuenta existente, inexistente, límites alcanzados, fallo SMTP o fallo del limitador. Programar entrega best-effort con `next/server` `after()` desde el handler de Next para que la latencia SMTP no se convierta en señal de existencia; no usar promesas detached. El host de despliegue MUST soportar el ciclo de vida/waitUntil requerido por Next `after()` y esto se debe verificar por entorno antes de habilitar entregas. Registrar fallos con un evento estático, sin token, error SMTP, correo ni secretos. Enviar al correo asociado a la cuenta, sin verificación adicional.
- Configurar SMTP con `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`; `SMTP_TLS_CA` es opcional para una CA privada de confianza. Definir el origen canónico con `APP_URL` y el encabezado establecido por ingreso con `TRUSTED_PROXY_IP_HEADER`. Exigir TLS estricto, validación de certificado y timeouts. No usar el encabezado Host ni incluir valores secretos en archivos versionados, respuestas o logs.
- Aplicar límites exactos en ventana móvil de 15 minutos mediante eventos en PostgreSQL compartido. Muestrear `clock_timestamp()` después de adquirir advisory locks ordenados por HMAC; contar en SQL y registrar solo mientras la clave esté bajo su umbral, manteniendo filas acotadas aunque sigan llegando rechazos. La dimensión aún bajo su límite cuenta intentos aunque otra dimensión ya bloquee la operación. Forgot-password: 5 por cuenta y 20 por IP; reset-password: 20 intentos por IP en bucket separado, comprobado antes de bcrypt. Eliminar eventos vencidos. No usar memoria local ni un contador por instancia.
- Obtener IP solo del encabezado de ingreso configurado explícitamente (`TRUSTED_PROXY_IP_HEADER`), que el proxy de confianza debe sobrescribir. Rechazar el valor si falta o no es una IP literal y responder genéricamente sin emitir correo. El despliegue debe impedir acceso directo a la app que eluda el proxy; Elysia bajo el adaptador Node/Next no expone una IP de peer confiable en este handler.
- Coordinar invalidación de sesión tras éxito con `acceso-y-membresias`.
- Para el enlace de reset, el proxy mueve el token del query a una cookie HttpOnly, SameSite=Lax, Secure en producción y de vida limitada a la expiración del token, y redirige a una URL sin token con el marcador no secreto `recovery=1`. Lax permite enviar la cookie en la navegación GET de nivel superior que sigue al enlace de correo. El marcador distingue el landing/refresh válido de una visita directa sin token; esta última limpia una cookie residual. La cookie se mantiene HttpOnly y no se serializa en HTML, props React ni JavaScript; un Route Handler del mismo origen valida Origin, toma la IP del mismo header confiable y llama el mismo servicio limitado usado por el API existente. La ruta anidada comparte el Path de la cookie. Limpiar al completar con éxito, ante token inválido/vencido, o cuando el enlace trae un parámetro token ausente/ambiguo; conservarla para refresh, fallo temporal, rate limit y corrección de contraseña.
- El endpoint y la URL limpia conservan `no-store`, `no-referrer` y `noindex`; el reset no carga recursos externos propios. La contraseña solo se envía al Route Handler same-origin; el API público existente sigue aceptando su contrato de token en body.
- Permitir que las rutas exactas de solicitud/reset eviten redirects por sesión. Validar APP_URL como HTTPS sin credenciales/query/fragment, con HTTP permitido solo en loopback fuera de producción.
- Incluir `sessionVersion` en todos los JWT API/SSR; cada validador compara cuenta/versión con DB en toda solicitud autenticada y valida empresa, membresía y rol desde DB solo en el ámbito workspace. Las operaciones de cuenta sin empresa conservan acceso si la cuenta está activa. Rechazar tokens legacy sin claim; exigir login explícito nuevo. No usar `iat`/`passwordChangedAt`: timestamps pueden coincidir en precisión de segundos y permitir ambigüedad temporal. La migración de `acceso-y-membresias` se verificó y aplicó localmente; el rollout de producción requiere coordinación independiente.
- No exigir verificación adicional del correo asociado. Las pruebas de migraciones usan bases desechables o la base de desarrollo local autorizada; no acceder a bases remotas.

## Risks / Trade-offs

- Fallo SMTP significa que la persona no recibe enlace aunque la respuesta siga genérica → registrar evento interno sin token ni secretos y permitir nuevo intento sujeto a los límites definidos.
- La tabla de eventos de límite requiere una migración aditiva coordinada antes de habilitar el endpoint en producción; la migración se verificó y aplicó en desarrollo local.
- El endpoint de validación de reset tiene su propio máximo de 20 intentos por IP/15 minutos, separado del bucket de solicitudes de recuperación, y rechaza de forma indistinguible a un token inválido antes de ejecutar bcrypt.
- La confianza del encabezado de IP depende del ingreso: si el proxy no lo sobrescribe o la aplicación puede recibir tráfico directo, un cliente podría falsificarlo → documentar como prerrequisito de despliegue y fallar cerrado cuando el encabezado no esté configurado/presente.
- `after()` requiere contexto real de Next Route Handler y soporte de la plataforma para esperar `waitUntil`/duración configurada; su soporte varía por host. La prueba HTTP local verifica runtime local, no demuestra soporte del host de producción.
- Una consulta seguida de update no atómico puede aceptar dos usos → probar concurrencia y confirmar que la condición/retorno de fila se ejecuta en PostgreSQL dentro de una transacción.
- Sin proveedor configurado no existe entrega efectiva → no declarar éxito de entrega; habilitar flujo solo tras configuración operativa.

## Migration Plan

Los campos de token hash/expiración existen; `sessionVersion` requiere la migración aditiva descrita en `acceso-y-membresias`. La migración y el incremento transaccional se verificaron localmente en API y SSR. Coordinar por separado el despliegue de todos los emisores/validadores en producción; JWT antiguos sin versión requieren reautenticación explícita, no conversión transparente. Configurar proveedor antes del envío. Rollback no debe relajar validación ni volver a aceptar tokens ya revocados; si no se puede garantizar, detener/revertir el despliegue preservando el rechazo.

## Open Questions

- La configuración operativa de SMTP debe proporcionarse por entorno en el despliegue; no se incluyen credenciales en el cambio.
- No se exige verificación adicional del correo. La política de límites de solicitud queda fijada en esta especificación.
- El rollout de producción de `sessionVersion` y del limitador requiere coordinación independiente; la autorización y las verificaciones realizadas corresponden solo al entorno local.
