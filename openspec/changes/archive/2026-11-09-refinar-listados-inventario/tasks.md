# Tasks

## 1. Listados de inventario

- [x] 1.1 Revisar productos, categorías y unidades frente a la portada y Hallmark; registrar hallazgos y límites de la auditoría.
- [x] 1.2 Adaptar los encabezados y contenedores de las tres páginas sin cambiar las tablas ni sus consultas; comprobar acciones y filtros en navegador.

## 2. Verificación

- [x] 2.1 Comprobar las tres páginas a 390 y 1440 px, claro y oscuro, teclado y desbordamiento; registrar evidencia y limitaciones.
- [x] 2.2 Ejecutar detector Impeccable, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`; registrar resultados.

### Auditoría y evidencia

- La portada y Hallmark Coral orientan la jerarquía tipográfica y los divisores finos; se conserva la tabla operativa existente y sus superficies semánticas, sin copiar marca ni paleta.
- Las tres vistas se comprobaron en navegador con cuenta y base sintéticas a 390 y 1440 px, en claro y oscuro: 12 combinaciones sin desbordamiento global. Las tablas mantienen desplazamiento horizontal interno cuando lo necesitan.
- Productos con un registro y categorías/unidades vacías: los tres formularios de creación abren y cierran con Escape; el filtro de nombre de productos muestra tanto coincidencia como estado vacío. No se realizaron operaciones destructivas.
- Hallazgos anteriores fuera de este cambio: la paginación vacía indica «Página 1 de 0»; productos ejecuta una consulta duplicada y registra su resultado en servidor. Las primitivas compartidas no se modificaron.
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` correctos (81 pasan y 19 se omiten por servicios no configurados). `typecheck` se repitió con éxito después del build, ya que al ejecutarlos simultáneamente faltaron momentáneamente tipos generados. No se probaron dispositivos físicos.

## Workflow follow-up

- Validar y archivar el cambio; revisar diff y crear commit limitado al alcance sin push.
