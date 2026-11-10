# Tasks

## 1. Auditoría e implementación

- [x] 1.1 Auditar las cuatro vistas respecto a la portada y Hallmark; registrar hallazgos.
- [x] 1.2 Adaptar presentación sin alterar permisos, datos ni acciones.

## 2. Verificación

- [x] 2.1 Comprobar móvil y escritorio, temas y controles; registrar evidencia y límites.
- [x] 2.2 Ejecutar detector, lint, typecheck, pruebas y build; registrar resultados.

### Auditoría y evidencia

- Se aplicaron jerarquía y divisores de la portada y Hallmark; notificaciones tenía dos landmarks principales y ahora tiene uno. Consultas y permisos sin cambios.
- Base y cuenta sintéticas aisladas: cuatro vistas a 390 y 1440 px, claro y oscuro, 16 combinaciones sin desbordamiento global. Los diálogos de etiqueta y miembro abren y cierran con Escape; el formulario de empresa admite edición local sin guardar.
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` pasaron: 81 pruebas exitosas y 19 integraciones omitidas por servicios no configurados.
- Notificaciones mantiene una comprobación redundante de permisos preexistente. No se probaron dispositivos físicos, otros roles, notificaciones pobladas ni operaciones de guardado.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
