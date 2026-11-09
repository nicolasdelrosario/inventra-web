# Tasks

## 1. Dashboard y navegación

- [x] 1.1 Adaptar sidebar y cabecera a la dirección editorial, conservando rutas y filtrado por rol; comprobar menú, breadcrumb y foco en escritorio y móvil.
- [x] 1.2 Adaptar el resumen sin alterar consultas, permisos ni métricas y corregir el landmark anidado; comprobar valores, alertas y estado vacío.
- [x] 1.3 Actualizar `DESIGN.md` y su sidecar solo con la dirección realmente implementada; validar coherencia del contexto Impeccable.

## 2. Verificación integrada

- [x] 2.1 Auditar en navegador a 390 y 1440 px, claro y oscuro, teclado y rutas internas representativas; comprobar overflow y controles móviles.
- [x] 2.2 Verificar roles, empresas y alertas con datos aislados; confirmar que no se muestran datos ajenos ni métricas omitidas por permisos.
- [x] 2.3 Ejecutar detector Impeccable, pruebas focalizadas aplicables, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`; registrar resultados y limitaciones.

### Evidencia

- Hallmark Coral y la portada se usan como referencia de jerarquía, reglas finas y superficies neutras; el dashboard conserva navegación lateral y densidad operativa.
- Navegador con PostgreSQL aislado: 390 y 1440 px en claro y oscuro sin overflow; un landmark principal en resumen, menú y submenú operables, cierre con Escape y breadcrumb de categorías comprobados.
- Administrador y visor, dos empresas con un producto de bajo stock cada una: la alerta de la empresa activa es visible y no aparece la de la otra; el visor no ve Auditoría. Todos los roles actuales pueden leer alertas; la omisión para roles sin permiso se comprueba en `dashboard-alert-count.test.ts`, no con un rol real de navegador.
- Detector Impeccable: `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` correctos (81 pasan, 19 omitidos por servicios de integración no configurados). JSON del sidecar válido. No se midió rendimiento en dispositivo físico.

## Workflow follow-up

- Sincronizar la especificación y archivar el cambio después de completar y validar las tareas.
- Revisar el diff y crear un commit limitado al alcance, sin push.
