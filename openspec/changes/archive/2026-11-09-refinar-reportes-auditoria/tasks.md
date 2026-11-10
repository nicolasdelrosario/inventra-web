# Tasks

## 1. Auditoría e implementación

- [x] 1.1 Auditar ambas vistas frente a portada y Hallmark; registrar hallazgos y límites.
- [x] 1.2 Adaptar la presentación sin alterar filtros, exportación, datos ni permisos.

## 2. Verificación

- [x] 2.1 Comprobar ambas vistas en móvil y escritorio, claro y oscuro, filtros y controles pertinentes; registrar evidencia.
- [x] 2.2 Ejecutar detector Impeccable, lint, typecheck, pruebas y build; registrar resultados y límites.

### Auditoría y evidencia

- La auditoría inicial detectó dos landmarks principales en ambas vistas; se conserva uno y se adoptan la jerarquía y divisores de portada y Hallmark. Los controles de servidor y exportación no se cambiaron.
- Con datos y servidor aislados: ambas vistas a 390 y 1440 px, claro y oscuro, ocho combinaciones sin desbordamiento global. En stock bajo aparece el producto sintético y la exportación CSV lo incluye; se comprobó el estado de filtros inválidos y auditoría vacía.
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` pasaron: 81 éxitos y 19 integraciones omitidas por servicios no configurados.
- No se comprobaron eventos de auditoría poblados, todos los roles, dispositivos físicos ni contraste calculado. Las tablas existentes no declaran caption o scope; pendiente de evaluación accesible específica.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
