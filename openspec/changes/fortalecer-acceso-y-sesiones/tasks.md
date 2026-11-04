## 1. Revisar comportamiento de sesiones

- [ ] 1.1 Trazar login, SSR/dashboard y validación de cookie; reproducir y cubrir con prueba el caso de cookie revocada sin alterar onboarding sin empresa.
- [x] 1.2 Permitir login con cookie antigua sin redirección circular y mantener el rechazo de versiones de sesión previas al reset; cubierto por pruebas de proxy y comparación de versiones.

## 2. Cerrar exposiciones y autorización

- [x] 2.1 Retirar credenciales fijas del contenido público demo y desactivar o aislar el acceso; verificar página sin filtrar credenciales ni tocar la cuenta actual.
- [x] 2.2 Alinear permisos, navegación y página de auditoría con acceso exclusivo de administradores; verificar que Manager no accede ni recibe un error de página y que administradores conservan acceso.

## 3. Resolver políticas pendientes

- [ ] 3.1 Aprobar y documentar umbrales, ventanas, agrupación y respuestas para controles compartidos de login/registro; implementar solo tras la decisión y verificar concurrencia en pruebas.
- [ ] 3.2 Inventariar colisiones de email en base local desechable y acordar case identity y resolución; no crear migración destructiva sin aprobación explícita.
- [ ] 3.3 Implementar la política de email aprobada y verificar registro, login, recuperación y duplicados con casos de mayúsculas.

## 4. Verificación

- [ ] 4.1 Ejecutar pruebas focalizadas con una base PostgreSQL local desechable y comprobar que el procedimiento de limpieza elimina solo esa base.
- [ ] 4.2 Ejecutar `pnpm lint` y `pnpm typecheck`; validar manualmente flujos de onboarding sin empresa, revocación y sesión posterior a reset.
