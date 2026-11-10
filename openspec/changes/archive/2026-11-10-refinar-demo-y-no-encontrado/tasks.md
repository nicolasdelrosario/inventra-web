# Tasks

## 1. Auditoría e implementación

- [x] 1.1 Auditar demo y 404 respecto a portada y Hallmark y documentar hallazgos.
- [x] 1.2 Adaptar ambas superficies sin cambiar destinos ni habilitar demo.

## 2. Verificación

- [x] 2.1 Revisar ambas superficies en móvil y escritorio, temas, teclado y destinos; comprobar 404 protegido.
- [x] 2.2 Ejecutar detector Impeccable, lint, typecheck, pruebas y build; registrar evidencia y límites.

### Auditoría y evidencia

- Demo y 404 usaban efectos y animación distintos de la dirección de la portada y Hallmark; se reutilizó el shell de acceso y se simplificó el 404 sin cambiar sus enlaces.
- En navegador con base aislada, demo y 404 público y de producto inexistente se comprobaron a 390 y 1440 px, claro y oscuro, sin desbordamiento global y con un landmark principal. El enlace de login recibió foco y WhatsApp conservó su destino externo protegido. La ruta desconocida sin sesión redirige a login según el comportamiento existente.
- El 404 público autenticado respondió HTTP 404; el detalle de producto inexistente mostró la vista 404 con respuesta inicial HTTP 200. No se cambió la semántica HTTP en este ajuste visual.
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` pasaron: 81 pruebas exitosas y 19 integraciones omitidas por servicios no configurados. Sin pruebas en dispositivos físicos.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
