# Tasks

## 1. Listados operativos

- [x] 1.1 Auditar las tres vistas frente a la portada y Hallmark; registrar hallazgos y límites.
- [x] 1.2 Adaptar encabezados y eliminar landmark anidado sin modificar controles ni consultas; comprobar acciones en navegador.

## 2. Verificación

- [x] 2.1 Revisar tres vistas en móvil y escritorio, claro y oscuro, foco y desbordamiento; registrar resultados.
- [x] 2.2 Ejecutar detector Impeccable, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`; registrar evidencia.

### Auditoría y evidencia

- Se aplicaron jerarquía y divisores de la portada y Hallmark sin copiar marca ni cambiar tablas o lógica. Órdenes tenía dos landmarks principales; ahora hay uno.
- Base y cuenta sintéticas aisladas: tres vistas, 390 y 1440 px, claro y oscuro, 12 combinaciones sin desbordamiento global. Las tablas anchas mantienen desplazamiento interno.
- Se comprobó el foco, apertura y cierre con Escape de nuevo movimiento, el filtro de producto de kardex y edición de notas en el formulario de órdenes vacío; no se enviaron transacciones. La paginación vacía previa sigue mostrando «Página 1 de 0».
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` correctos (81 pasan y 19 se omiten por servicios no configurados). Sin pruebas en dispositivo físico ni registros de operación poblados.

## Workflow follow-up

- Validar y archivar; revisar diff y crear commit limitado al alcance sin push.
