# Design

## Context

Las tablas de inventario comparten componentes de contenido y paginación; el contenedor de tabla permite desplazamiento horizontal interno.

## Goals / Non-Goals

**Goals:** Estado vacío legible y paginación coherente sin afectar los resultados existentes.

**Non-Goals:** Modificar filtros, consultas, permisos, datos o cálculos de inventario.

## Decisions

- Corregir el comportamiento una sola vez en los componentes compartidos, en vez de duplicar soluciones por página.
- Mantener semántica de tabla y scroll interno en resultados poblados; verificar consumidores representativos y paginación no vacía.

## Risks / Trade-offs

- [Impacto transversal] → probar estados vacíos y poblados, páginas con filtros y navegación en móvil y escritorio.
- [Distintos estados paginados] → no confundir una página fuera de rango con ausencia total de resultados.
