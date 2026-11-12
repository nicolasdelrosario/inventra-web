## 1. Resolver alcance bloqueante

- [x] 1.1 Decisión aprobada: mantener cerrado el registro público general y conservar el onboarding existente para cuentas autorizadas sin empresa. Verificado en el código que no hay una ruta pública de registro expuesta.
- [x] 1.2 Decisión aprobada: «Mi cuenta» edita solo nombre y apellidos propios; administradores invitan trabajadores dentro de su empresa con roles predefinidos. No se habilitan edición de email/contraseña/avatar ni permisos configurables.
- [x] 1.3 Mantener el modelo de roles predefinidos, retirar promesas de permisos configurables no aprobadas y verificar RBAC con pruebas focalizadas.
- [x] 1.4 Preparar borradores internos no publicados de términos y privacidad basados en proveedor persona natural en Perú, clientes pyme y trabajadores autorizados; usar marcadores para nombre/RUC/contacto/hosting pendientes, y no crear rutas/enlaces públicos. La revisión profesional sigue siendo requisito de publicación.
- [x] 1.5 Conservar los filtros aprobados con selectores legibles de producto y almacén; verificar que la interfaz no solicita UUID.

## 2. Navegación y filtros aprobados

- [x] 2.1 Retirar u ocultar enlaces y controles de cuenta/configuración sin destino funcional aprobado; verificar navegación por roles y ausencia de destinos 404/no-op.
- [x] 2.2 Implementar selectores legibles de producto y almacén y validar sus referencias en servidor para consulta y exportación. Revisado: la página obtiene opciones mediante `getReportFilterOptions(session.companyId)`; las consultas limitan opciones y referencias por `companyId`; la ruta CSV repite autorización y validación de referencias. La ejecución del caso con ID ajeno queda separada en 3.2.
- [x] 2.3 Mantener roles predefinidos, corregir promesas no acordadas del README y verificar con prueba RBAC y revisión de enlaces.

## 3. Verificación

- [x] 3.1 Ejecutar las pruebas focalizadas locales de navegación, filtros y autorización disponibles. `node --import tsx --test tests/audit-role-access.test.ts tests/proxy-session-routing.test.ts tests/report-filters.test.ts`: 6 aprobadas, 1 omitida por falta de `TEST_DATABASE_URL`, 0 fallidas.
- [x] 3.2 Verificar con PostgreSQL desechable que filtros con IDs de otro tenant se rechazan sin revelar datos. `tests/report-filters.test.ts`: 5 aprobadas, 0 fallidas.
- [x] 3.3 Ejecutar ESLint y `tsc --noEmit` con las dependencias instaladas; `pnpm lint` y `pnpm typecheck` finalizan correctamente.

## 4. Mi cuenta

- [x] 4.1 Implementar validación estricta y actualización de `name`, `paternalLastName` y `maternalLastName` usando exclusivamente el usuario de la sesión; `tests/account-profile.test.ts` cubre campos extra/vacíos y `tests/account-profile.integration.test.ts` en PostgreSQL aislado confirma que solo se modifica el usuario autenticado y rechaza versión de sesión obsoleta.
- [x] 4.2 Añadir página y navegación «Mi cuenta» con formulario accesible y estados de guardado/error; el formulario solo hace editables los tres campos personales y muestra el correo en modo solo lectura; no incluye controles de contraseña, avatar ni rol.

## 5. Invitaciones de trabajadores

- [x] 5.1 Añadir almacenamiento de invitaciones tenant-scoped con token hasheado, correo normalizado, rol concedible, vencimiento y consumo; aplicar migración aditiva y verificar su creación en PostgreSQL sintético local.
- [x] 5.2 Implementar creación/reemisión de invitaciones solo con `INVITE_USER`, invalidación de la invitación pendiente previa, validación de rol/tenant y envío SMTP existente. La integración PostgreSQL/SMTP local verifica denegación a viewer, aislamiento tenant, reemisión y revocación al fallar la entrega.
- [x] 5.3 Implementar aceptación de un solo uso: crear cuenta invitada con contraseña nueva o vincular cuenta existente autenticada con correo coincidente. `tests/membership-invitations.integration.test.ts` verifica vencimiento, replay, correo distinto, membresía transaccional, cuenta nueva/existente y aislamiento tenant; QA de navegador confirmó retorno desde login y aceptación de ambos tipos de cuenta.
- [x] 5.4 Sustituir «Crear miembro» con contraseña compartida por «Invitar trabajador» y añadir estados de aceptación; QA funcional/visual en navegador verificó Mi cuenta, formulario de invitación, selector de roles y aceptación en vistas de escritorio y móvil.

## 6. Verificación integrada

- [x] 6.1 Verificación final: `pnpm test` (94 aprobadas, 22 omitidas por requerir servicios/datos de integración), `pnpm lint`, `pnpm typecheck` y `pnpm build` pasan; la prueba focalizada `tests/membership-invitations.integration.test.ts` pasa contra PostgreSQL 16 y SMTP local desechables; QA funcional/visual confirma los flujos y `openspec validate --strict` pasa.
