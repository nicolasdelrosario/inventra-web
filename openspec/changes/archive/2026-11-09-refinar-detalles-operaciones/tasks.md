# Tasks

## 1. Detalles operativos

- [x] 1.1 Auditar movimiento y orden frente a portada y Hallmark; registrar hallazgos.
- [x] 1.2 Adaptar presentación y accesibilidad sin alterar funciones; verificar datos y acciones en navegador.

## 2. Verificación

- [x] 2.1 Revisar ambos detalles en móvil y escritorio, claro y oscuro y teclado; documentar desbordamiento y límites.
- [x] 2.2 Ejecutar detector Impeccable, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`; registrar resultados.

### Auditoría y evidencia

- La jerarquía y divisores siguen la ficha de producto, portada y Hallmark; el regreso de movimiento ahora tiene nombre accesible y la orden conserva un único landmark principal.
- Base y cuenta sintéticas aisladas con movimiento y orden en borrador: ocho combinaciones de 390/1440 px y claro/oscuro sin desbordamiento global; datos y acciones del borrador visibles. Foco y regreso de movimiento y edición local de notas comprobados sin enviar operaciones.
- Detector Impeccable `[]`; `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test` correctos (81 pasan y 19 omitidas por servicios no configurados). No se verificaron recepciones, otros estados de orden, registros con partidas ni dispositivos físicos.

## Workflow follow-up

- Validar, archivar y crear commit acotado sin push.
