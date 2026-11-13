# Design

## Context

Ver `proposal.md`. Los controles se componen en `DataTableFilterMenu` y `DataTableFilterItem`; los controles interiores usan `h-8`/`h-full`, pero los botones `size="sm"` tienen alto 28 px.

## Goals / Non-Goals

**Goals:** Igualar el alto a 28 px preservando contenido, foco e interacción; nombrar específicamente el botón de quitar.

**Non-Goals:** Cambiar viewport, permisos, lógica de filtros o los 15 consumidores.

## Decisions

- Usar clases de alto explícitas de 28 px en el grupo y en controles interiores; ajustar el contenedor para que no imponga 32 px ni recorte elementos.
- Añadir un `aria-label` descriptivo al botón X, dejando intacto su handler.
- Confirmar el alcance compartido mediante búsqueda de los 15 consumidores y validar lint/typecheck y prueba focal existente.

## Risks / Trade-offs

- [Riesgo] Controles complejos podrían recortar su contenido al reducir la altura → aplicar tamaño al grupo coherentemente y revisar controles de rango, booleanos y selectores.

## Migration Plan

Sin migración ni cambios de datos; revertir únicamente este componente si aparece clipping.
