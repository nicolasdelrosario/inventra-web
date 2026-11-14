# Tasks

## 1. Contrato y persistencia

- [x] 1.1 Revisar sesión, resolución de empresa/rol, creación de compañía y servicio de movimientos; registrar en diseño el punto de integración exacto y verificar que no amplía permisos.
- [x] 1.2 Añadir persistencia de espacios demo y cuotas/caducidad con migración no destructiva; verificar generación y aplicación sobre PostgreSQL desechable.
- [x] 1.3 Añadir prueba de integración de expiración, derivación del contexto demo y rechazo de empresa ajena; verificar contra PostgreSQL desechable.

## 2. Creación y operación aislada

- [x] 2.1 Implementar inicio concurrente con límite por IP confiable, cookie segura, tenant nuevo y carga sintética transaccional; verificar rollback y sesiones concurrentes en integración PostgreSQL desechable.
- [x] 2.2 Construir datos iniciales a través de servicios existentes para operaciones de stock; verificar stock, lotes, compras, kardex, alertas y reportes por SQL/API en integración y navegador.
- [x] 2.3a Bloquear invitaciones, actualización de perfil, recuperación/reset de credenciales y acceso a adjuntos desde contexto demo; verificar servicios de invitaciones/perfil y reset contra PostgreSQL desechable.
- [x] 2.3b Aplicar cuotas concurrentes de 100 productos, 500 movimientos y 10 almacenes en sus servicios de creación; verificar rechazo al alcanzar cada límite en PostgreSQL desechable.
- [x] 2.3 Aplicar guardas de contexto demo a emails, invitaciones, cambios de credenciales y cuotas de mutación; verificar que no hay efectos externos ni escrituras parciales.
- [x] 2.4 Integrar la página `/demo`, indicador visible de temporalidad y CTA de inicio; verificar teclado, estado de error sin IP confiable y anchos 390/1440px en navegador.
- [x] 2.5 Agregar al Hero de la landing un CTA visible a `/demo`, manteniendo la navegación de funcionalidades; verificar escritorio, móvil y accesibilidad.

## 3. Caducidad y verificación de extremo a extremo

- [x] 3.1 Añadir limpieza por cron autenticado, borrado limitado a demos expiradas y purga al crear; probar idempotencia y preservar una empresa no demo en PostgreSQL desechable.
- [x] 3.1a Implementar limpieza transaccional por lotes únicamente desde demo_spaces vencidos, encolar objetos adjuntos para borrado externo y purgar durante nuevas creaciones; verificar FK y tenant no-demo en PostgreSQL desechable.
- [x] 3.1b Configurar Vercel Schedules cada 15 minutos con POST a la ruta de limpieza y `CRON_SECRET`; verificar autorización y rechazo antes de limpiar.
- [x] 3.2 Verificar aislamiento, recorrido de inventario y expiración en navegador móvil/escritorio y confirmar datos de otra sesión inaccesibles.
- [x] 3.3 Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm build`, pruebas focalizadas e integración; validar OpenSpec, revisar diff y archivar el cambio.

## Workflow follow-up

- Crear commits atómicos solo de este alcance y sus pruebas/especificaciones después de completar verificaciones; no hacer push.
