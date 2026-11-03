## 1. Entrega de recuperación

- [x] 1.1 Configurar transporte SMTP mediante variables de entorno sin versionar credenciales; verificar entrega con SMTP TLS local desechable y confirmar que secretos no aparecen en logs.
- [x] 1.2 Conectar `src/models/auth/mvc/controller.ts` y `src/models/auth/mvc/service.ts` para intentar entregar el enlace al correo asociado mediante `after()` de Next.js sin verificación adicional y mantener respuesta pública genérica para cuentas existentes, inexistentes y fallos SMTP; verificar respuesta y ausencia de token. La entrega es best-effort y requiere soporte `waitUntil` del host, no verificado en producción.
- [x] 1.3 Añadir pruebas que comparen respuesta pública con cuenta existente e inexistente y cubran fallo del proveedor; verificar registro interno del fallo sin token ni secretos.
- [x] 1.4 Crear páginas accesibles de solicitud/reset; mover el token a cookie HttpOnly Lax sin serializarlo en HTML/JS; enviar reset mediante Route Handler same-origin con validación Origin y servicio/rate limiter compartido. Conservar cookie para refresh/reintento y limpiar ante éxito/expiración o parámetro vacío/ambiguo; preservar API token-body.
- [x] 1.5 Permitir las rutas exactas de recuperación con sesión activa y añadir cabeceras de privacidad, caché y noindex para la página de reset.
- [x] 1.6 Validar que APP_URL use HTTPS, sin credenciales/query/fragment; permitir HTTP solo para loopback fuera de producción.

## 2. Token, abuso y consumo

- [x] 2.1 Mantener como destinatario el correo asociado sin verificación adicional; revisar `src/server/db/schema.ts` e implementar expiración y persistencia exclusiva del hash del token aleatorio; verificar token no persistido en claro.
- [x] 2.2 Consumir token y cambiar contraseña en operación atómica de un solo uso; probar peticiones repetidas/concurrentes, expiración y alteración.
- [x] 2.3 Limitar en PostgreSQL compartido con ventanas móviles de 15 minutos: 5 solicitudes por cuenta y 20 por IP; además 20 validaciones de token por IP en bucket separado. Serializar concurrencia, tomar reloj DB después de locks, usar claves HMAC, acotar filas y limpiar eventos vencidos; verificar límites mezclados, ráfagas denegadas, IP no confiable y fallos genéricos. La migración aditiva se probó en bases desechables y se aplicó a la base de desarrollo local recreada; no se ha desplegado en producción.
- [x] 2.4 Tras aprobación y migración coordinada de `acceso-y-membresias`, incrementar `sessionVersion` en la misma transacción que consume token y cambia contraseña; probar rechazo en API/SSR de JWT previo y aceptación de nuevo login válido, conservando operaciones autenticadas de cuenta sin empresa y exigiendo empresa/membresía vigente solo para workspace. Verificado en PostgreSQL 16 efímero con el esquema del baseline inmutable `8af3c9afd8020ffb60337a00eafa2aa484c5bac2` (custom fields presentes, recuperación aún ausente) y ejecución SQL real de las migraciones `20261030_session_version.sql` y `20261102_password_recovery_rate_events.sql`; cubre membresía/empresa inactivas. Validación exclusivamente local; rollout en producción no verificado.

## 3. Pruebas y verificación

- [x] 3.1 Añadir pruebas de respuestas sin afirmación de entrega, indistinguibles, token hash/expiración/single-use, límites de solicitudes y validación, concurrencia mixta, expiración y limpieza de eventos, acotamiento de ráfagas y rechazos de IP no confiable; usar exclusivamente SMTP local y PostgreSQL loopback desechables, sin bases reales.
- [x] 3.2 Ejecutar pruebas focalizadas existentes, `pnpm lint` y `pnpm typecheck`; usar exclusivamente bases de datos locales de prueba, sin acceder a bases remotas.
- [x] 3.3 Probar política de APP_URL, rutas/cabeceras del proxy y ausencia de propagación del token en la URL tras cargar la página.
- [x] 3.4 Probar ausencia de Origin y `Sec-Fetch-Site` contradictorio; ejecutar flujo Next+SMTP con base PostgreSQL loopback desechable: link, handoff, refresh, reset exitoso, expiración y single-use. Inicializar solo con export del schema Drizzle, sin aplicar migraciones. Ambos tests copian el proyecto temporal sin `next-env.d.ts`; `next build`/`next dev` lo generan allí, así que no dependen del archivo generado en el checkout.
