## 1. Revisar comportamiento de sesiones

- [x] 1.1 Cubrir localmente el routing de login y onboarding sin empresa: `tests/proxy-session-routing.test.ts` confirma que una cookie antigua no bloquea login, que las rutas de selección/creación de empresa siguen accesibles sin `companyId` y que dashboard dirige al onboarding.
- [x] 1.2 Permitir login con cookie antigua sin redirección circular y mantener el rechazo de versiones de sesión previas al reset; cubierto por pruebas de proxy y comparación de versiones.
- [x] 1.3 Cubrir con PostgreSQL y Next SSR la sesión previa al reset: dashboard funciona antes, redirige a login después de revocar la versión, login sigue accesible sin bucle y los usuarios sin empresa conservan acceso a onboarding. Cubierto por `tests/recovery-reset-flow.integration.test.ts` (1/1 aprobada).

## 2. Cerrar exposiciones y autorización

- [x] 2.1 Retirar credenciales fijas del contenido público demo y desactivar o aislar el acceso; verificar página sin filtrar credenciales ni tocar la cuenta actual.
- [x] 2.2 Alinear permisos, navegación y página de auditoría con acceso exclusivo de administradores; verificar que Manager no accede ni recibe un error de página y que administradores conservan acceso.

## 3. Resolver políticas pendientes

- [x] 3.1 Política aprobada y especificada: login 5 fallos/email+IP y 50/IP por ventana móvil de 15 minutos; registro, si se habilita, 5/IP/hora; no reset en login correcto, 429 con `Retry-After`, sin extender ventanas por rechazos. Origen de IP requiere configuración explícita del proxy.
- [ ] 3.2 Inventariar colisiones de email en la copia local anonimizada pendiente y acordar resolución manual; no crear migración destructiva ni constraint normalizada hasta completar esta auditoría. La observación previa de cero duplicados en `inventra_db` no cierra esta tarea: no está confirmada la procedencia anonimizada exigida para la copia auditada.
- [x] 3.3 Implementar y probar cuotas compartidas de login e identidad email-insensitive en login/recuperación; mantener cerrado el endpoint público de registro. PostgreSQL/Next HTTP cubre ventanas, concurrencia, `429`/`Retry-After`, no reset tras login correcto, email mixto y colisiones ambiguas; no se creó constraint normalizada.
- [ ] 3.4 Definir en el entorno de despliegue el header de IP que el proxy confiable sobrescribe y verificarlo de extremo a extremo; hasta entonces no habilitar cuotas por headers arbitrarios ni considerar producción protegida por límites IP.

## 4. Verificación

- [x] 4.1 Ejecutar pruebas focalizadas en PostgreSQL 16 desechable, incluyendo migración/reset SSR. Se verificó el borrado de una base de prueba conservando una base centinela independiente.
- [x] 4.2 Ejecutar ESLint y `tsc --noEmit` con los binarios instalados; ambos finalizaron correctamente tras normalización y cuotas.
- [x] 4.3 Verificar localmente las rutas de recuperación, el traspaso HttpOnly del token, el bypass de redirecciones por cookies obsoletas, la protección noindex/no-store y el rechazo de POST cross-origin. `node --import tsx --test tests/recovery-pages.test.ts`: 4 aprobadas, 0 fallidas.
- [x] 4.4 Validar manualmente la experiencia visual completa en una app y base sintéticas aisladas: cuenta sin empresa → creación de empresa → dashboard; reset exitoso → rechazo de la sesión anterior → login con la contraseña nueva → dashboard. El flujo de reset simuló localmente el header de IP confiable; no valida la configuración del proxy de producción pendiente en 3.4.
