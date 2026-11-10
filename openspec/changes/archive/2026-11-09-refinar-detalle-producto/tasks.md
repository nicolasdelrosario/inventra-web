# Tasks

## 1. Detalle de producto

- [x] 1.1 Auditar la vista existente frente a la portada y Hallmark y registrar hallazgos verificables.
- [x] 1.2 Ajustar presentación y esqueletos sin cambiar datos ni acciones; comprobar edición y navegación en navegador.

## 2. Verificación

- [x] 2.1 Revisar móvil y escritorio, claro y oscuro, texto largo, teclado y desbordamiento; registrar evidencia y límites.
- [x] 2.2 Ejecutar detector Impeccable, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`; registrar resultados.

### Auditoría y evidencia

- La vista previa mostraba tarjetas y un regreso de icono sin nombre accesible; se adoptaron divisores y jerarquía de la portada y Hallmark, y se nombró el enlace de regreso.
- Base y cuenta sintéticas aisladas: vistas a 390 y 1440 px, en claro y oscuro sin desbordamiento global; datos, precios y secciones presentes. Edición abre y cierra con Escape; regreso por enlace y foco comprobados.
- Nombre y descripción sintéticos largos no causan desbordamiento global en móvil. Tablas de relaciones vacías siguen mostrando la paginación previa «Página 1 de 0»; no se modificaron tablas compartidas ni se probaron dispositivos físicos.
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` correctos (81 pasan, 19 omitidas por servicios de integración no configurados).

## Workflow follow-up

- Validar y archivar el cambio; revisar diff y crear commit limitado al alcance sin push.
