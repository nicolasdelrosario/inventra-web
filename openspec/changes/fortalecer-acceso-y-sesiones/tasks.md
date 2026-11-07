## 1. Revisar comportamiento de sesiones

- [x] 1.1 Cubrir localmente el routing de login y onboarding sin empresa: `tests/proxy-session-routing.test.ts` confirma que una cookie antigua no bloquea login, que las rutas de selección/creación de empresa siguen accesibles sin `companyId` y que dashboard dirige al onboarding.
- [x] 1.2 Permitir login con cookie antigua sin redirección circular y mantener el rechazo de versiones de sesión previas al reset; cubierto por pruebas de proxy y comparación de versiones.
- [x] 1.3 Cubrir con PostgreSQL y Next SSR la sesión previa al reset: dashboard funciona antes, redirige a login después de revocar la versión, login sigue accesible sin bucle y los usuarios sin empresa conservan acceso a onboarding. Cubierto por `tests/recovery-reset-flow.integration.test.ts` (1/1 aprobada).

## 2. Cerrar exposiciones y autorización

- [x] 2.1 Retirar credenciales fijas del contenido público demo y desactivar o aislar el acceso; verificar página sin filtrar credenciales ni tocar la cuenta actual.
- [x] 2.2 Alinear permisos, navegación y página de auditoría con acceso exclusivo de administradores; verificar que Manager no accede ni recibe un error de página y que administradores conservan acceso.

## 3. Resolver políticas pendientes

- [ ] 3.1 Aprobar y documentar umbrales, ventanas, agrupación y respuestas para controles compartidos de login/registro; implementar solo tras la decisión. `tests/recovery-http.integration.test.ts` pasó y verifica limitación actual con SMTP simulado, pero no sustituye la aprobación de política.
- [ ] 3.2 Inventariar colisiones de email en base local desechable y acordar case identity y resolución; no crear migración destructiva sin aprobación explícita.
- [ ] 3.3 Implementar la política de email aprobada y verificar registro, login, recuperación y duplicados con casos de mayúsculas.

## 4. Verificación

- [x] 4.1 Ejecutar pruebas focalizadas en PostgreSQL 16 desechable, incluyendo migración/reset SSR. Se verificó el borrado de una base de prueba conservando una base centinela independiente.
- [x] 4.2 Ejecutar ESLint y `tsc --noEmit` con los binarios instalados; ambos finalizaron correctamente. Corresponden a los scripts `lint` y `typecheck` del `package.json`.
- [x] 4.3 Verificar localmente las rutas de recuperación, el traspaso HttpOnly del token, el bypass de redirecciones por cookies obsoletas, la protección noindex/no-store y el rechazo de POST cross-origin. `node --import tsx --test tests/recovery-pages.test.ts`: 4 aprobadas, 0 fallidas.
- [ ] 4.4 Validar manualmente la experiencia visual completa de onboarding sin empresa, revocación y sesión posterior a reset. La cobertura HTTP/SSR automatizada está en 1.3/4.1; esta revisión manual de interfaz aún no se realizó.
