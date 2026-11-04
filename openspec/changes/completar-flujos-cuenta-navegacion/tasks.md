## 1. Resolver alcance bloqueante

- [ ] 1.1 Obtener decisión de producto sobre exponer registro público, incluidos público objetivo, controles de abuso, estado inicial de membresía y verificación; verificar que existe decisión aprobada antes de crear pantalla y preservar el onboarding existente sin empresa.
- [ ] 1.2 Obtener decisión explícita sobre si perfil editable e invitaciones pertenecen al alcance, con actores y acciones permitidos; verificar decisión aprobada antes de implementar cualquiera de esos flujos.
- [x] 1.3 Mantener el modelo de roles predefinidos, retirar promesas de permisos configurables no aprobadas y verificar RBAC con pruebas focalizadas.
- [ ] 1.4 Solicitar contenido legal aprobado y destino legal definido; verificar aprobación antes de publicar páginas o enlaces, sin redactar contenido en implementación.
- [x] 1.5 Conservar los filtros aprobados con selectores legibles de producto y almacén; verificar que la interfaz no solicita UUID.

## 2. Navegación y filtros aprobados

- [x] 2.1 Retirar u ocultar enlaces y controles de cuenta/configuración sin destino funcional aprobado; verificar navegación por roles y ausencia de destinos 404/no-op.
- [x] 2.2 Implementar selectores legibles de producto y almacén y validar sus referencias en servidor para consulta y exportación. Revisado: la página obtiene opciones mediante `getReportFilterOptions(session.companyId)`; las consultas limitan opciones y referencias por `companyId`; la ruta CSV repite autorización y validación de referencias. La ejecución del caso con ID ajeno queda separada en 3.2.
- [x] 2.3 Mantener roles predefinidos, corregir promesas no acordadas del README y verificar con prueba RBAC y revisión de enlaces.

## 3. Verificación

- [x] 3.1 Ejecutar las pruebas focalizadas locales de navegación, filtros y autorización disponibles. `node --import tsx --test tests/audit-role-access.test.ts tests/proxy-session-routing.test.ts tests/report-filters.test.ts`: 6 aprobadas, 1 omitida por falta de `TEST_DATABASE_URL`, 0 fallidas.
- [ ] 3.2 Verificar explícitamente con PostgreSQL desechable que filtros con IDs de otro tenant se rechazan sin revelar datos; la integración tenant-scoped está omitida mientras no haya `TEST_DATABASE_URL`.
- [x] 3.3 Ejecutar ESLint y `tsc --noEmit` con las herramientas instaladas; ambos finalizan correctamente. `pnpm exec` no se usa porque intenta instalar dependencias y falla por scripts bloqueados.
