# Design

## Context

See `proposal.md` for motivation and `specs/` for behavior. La página actual es un placeholder público. Los datos y servicios existentes se particionan por `companyId`; invitaciones envían correo desde su servicio. La demo debe usar la autorización normal y tener identidad temporal verificable en servidor.

## Goals / Non-Goals

**Goals:** Asociar una cookie opaca a un espacio demo marcado en servidor; sembrar mediante servicios de dominio; caducar y limpiar en cascada; aplicar cuotas y bloquear acciones con efectos fuera del espacio.

**Non-Goals:** Bypassear permisos, crear credenciales/cuentas de acceso públicas, prolongar sesiones, persistir IP sin necesidad o convertir la demo en un tenant productivo.

## Decisions

- Representar la demo explícitamente en persistencia y derivar `isDemo` en `resolveSession` desde la empresa y su registro demo vigente; no aceptar esa marca desde el JWT. Reutilizar la cookie JWT HttpOnly ya creada por el login con una identidad efímera individual y TTL máximo 2 h. Una empresa demo expirada invalida el JWT en cada API/SSR aunque el JWT no haya expirado aún. No se requieren credenciales ni cookies bearer paralelas.
- Crear dentro de una transacción un usuario sintético único, empresa marcada demo y membresía ADMIN de ese usuario solamente; todas las operaciones siguen pasando por la matriz RBAC y la empresa activa. Bloquear en servidor funciones de invitar/cambiar credenciales/correo en cualquier capa antes de efectos; la membresía admin aislada no confiere acceso a otras empresas.
- Sembrar el dataset dentro de transacción usando las operaciones existentes donde sean necesarias para kardex/stock; para catálogos iniciales solo insertar modelos validados en la misma transacción. No crear existencias/kardex por una ruta especial que eluda reglas.
- Límites: duración 2 horas; 3 creaciones por IP confiable por hora; 100 productos, 500 movimientos, 10 almacenes. Rechazar por defecto creación por IP cuando no hay IP confiable, evitando inventar confianza en headers; el CTA informa indisponibilidad sin bloquear el resto del sitio.
- Limpieza idempotente mediante endpoint autenticado y borrado en lote de empresas demo expiradas, con FK cascade; también purgar hasta 50 vencidas durante cada creación para tolerar retrasos del scheduler. En Vercel, `vercel.json` configura `schedules` cada 15 minutos con POST a `/api/cron/demo-cleanup`; `CRON_SECRET` se valida como bearer antes de borrar. Esta frecuencia respeta el mínimo de Hobby y reduce la permanencia física tras expirar. No borrar por prefijo o edad a empresas sin marca demo.
- Deshabilitar correo/invitación/cambios de cuenta según contexto demo antes de la llamada externa; controles de cuota transaccionales para evitar carreras entre peticiones.

## Risks / Trade-offs

- [Los servicios pueden asumir una cuenta persistida o rol admin] → adaptar el mecanismo de sesión con la mínima identidad efímera y pruebas de autorización; no saltarse el control de tenant.
- [El volumen de siembra puede bloquear la transacción] → dataset pequeño, un lote transaccional y pruebas de concurrencia; no añadir fixtures de producción.
- [IP confiable no configurada impediría iniciar demos] → fallo cerrado documentado; verificar configuración de proxy antes de habilitar en producción.
- [Cron no ejecutado dejaría filas caducadas] → denegar siempre tras TTL, purgar vencidas al crear y verificar endpoint programado en despliegue.

## Migration Plan

Agregar tablas/columnas e índices no destructivos con migración generada y probarla en PostgreSQL desechable; desplegar primero esquema, luego código y cron. Rollback: desactivar CTA/endpoint y mantener tenants existentes intactos hasta vencer; limpiar solo filas marcadas demo mediante tarea segura, sin migraciones de borrado global.
