## 1. Resolver alcance bloqueante

- [ ] 1.1 Obtener decisión de producto sobre exponer registro público, incluidos público objetivo, controles de abuso, estado inicial de membresía y verificación; verificar que existe decisión aprobada antes de crear pantalla y preservar el onboarding existente sin empresa.
- [ ] 1.2 Obtener decisión explícita sobre si perfil editable e invitaciones pertenecen al alcance, con actores y acciones permitidos; verificar decisión aprobada antes de implementar cualquiera de esos flujos.
- [ ] 1.3 Confirmar si se mantiene el modelo de roles existente y retirar promesas de permisos configurables no aprobadas; verificar que README y UI no ofrecen configuración inexistente y que pruebas RBAC existentes pasan.
- [ ] 1.4 Solicitar contenido legal aprobado y destino legal definido; verificar aprobación antes de publicar páginas o enlaces, sin redactar contenido en implementación.
- [ ] 1.5 Conservar los filtros de reporte ya aprobados y definir sus etiquetas y selectores accesibles; verificar que el usuario no necesita conocer UUID para seleccionar producto o almacén.

## 2. Navegación y filtros aprobados

- [ ] 2.1 Retirar u ocultar enlaces y controles de cuenta/configuración sin destino funcional aprobado; verificar navegación por roles y ausencia de destinos 404/no-op.
- [ ] 2.2 Implementar selectores para los filtros aprobados de producto y almacén con opciones del tenant activo y validar cada valor también en consultas y exportaciones; verificar intento con ID de otro tenant no revela datos.
- [ ] 2.3 Mantener el modelo de autorización vigente y retirar las promesas no acordadas del README; verificar con pruebas de permisos y revisión de enlaces/documentación.

## 3. Verificación

- [ ] 3.1 Ejecutar pruebas focalizadas de navegación, filtros y autorización disponibles; verificar explícitamente rechazo de valores de tenant ajeno.
- [ ] 3.2 Ejecutar `pnpm lint` y `pnpm typecheck`; verificar que ambos finalizan correctamente.
