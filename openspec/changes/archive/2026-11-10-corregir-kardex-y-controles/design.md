# Design

## Context

La consulta devuelve cantidades y costos en campos de dominio; la tabla y su exportación deben usar esos mismos campos. La paginación compartida también se está corrigiendo en un cambio paralelo.

## Goals / Non-Goals

**Goals:** Mostrar valores existentes y nombrar controles sin alterar datos ni comportamiento de autorización.

**Non-Goals:** Recalcular existencias o costos; inventar política de valoración.

## Decisions

- Alinear identificadores y accesores de columna con las propiedades reales, comprobando filtros, ordenación y exportación antes de editar.
- Conservar primitivas existentes y añadir nombres accesibles descriptivos a los controles sin cambiar sus acciones.

## Risks / Trade-offs

- [Columnas usadas en URLs y exportaciones] → comprobar compatibilidad de filtros, orden y CSV antes de cambiar identificadores públicos.
- [Estado de tabla compartido] → coordinar el selector con el cambio `corregir-estados-tablas` para evitar sobrescrituras.
