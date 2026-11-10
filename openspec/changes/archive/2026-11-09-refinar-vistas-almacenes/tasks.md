# Tasks

## 1. Vistas de almacenes

- [x] 1.1 Auditar las tres vistas frente a portada y Hallmark; registrar hallazgos y límites.
- [x] 1.2 Adaptar los encabezados sin cambiar tablas ni consultas; comprobar controles disponibles en navegador.

## 2. Verificación

- [x] 2.1 Comprobar móvil y escritorio, temas claro y oscuro, foco y desbordamiento en las tres vistas; registrar evidencia.
- [x] 2.2 Ejecutar detector Impeccable, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`; registrar resultados.

### Auditoría y evidencia

- La jerarquía tipográfica y los separadores siguen el dashboard, la portada y Hallmark Coral; no se alteraron tablas, datos ni lógica de inventario.
- Cuenta y base aisladas: 390 y 1440 px, claro y oscuro, tres vistas sin desbordamiento global; las tablas anchas conservan desplazamiento horizontal interno. Un almacén sintético y estados vacíos de stock y lotes comprobados.
- Crear almacén, ajustar stock, transferir stock y crear lote: foco, apertura y cierre con Escape comprobados, sin enviar operaciones. La paginación vacía sigue mostrando «Página 1 de 0» y el texto vacío de tablas anchas puede quedar fuera del área visible inicial; son comportamientos compartidos previos fuera de alcance.
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` correctos (81 pasan, 19 omitidas por servicios de integración no configurados). Sin prueba en dispositivo físico ni operaciones de inventario reales.

## Workflow follow-up

- Validar y archivar el cambio; revisar diff y crear commit limitado al alcance sin push.
