# Design

## Context

Las vistas usan `Shell` y tablas de dominio con permisos y consultas por tenant. El dashboard y los listados de inventario ya establecen una jerarquía visual común.

## Goals / Non-Goals

**Goals:** Alineación visual de las tres vistas y legibilidad de sus controles.

**Non-Goals:** Cambiar lógica de stock, movimientos, lotes, permisos o componentes compartidos.

## Decisions

- Aplicar títulos y separadores locales como los listados ya adaptados: evita alterar tablas utilizadas por otros módulos.
- Mantener las tablas y sus filtros tal cual; no copiar marca ni contenido promocional de Hallmark.

## Risks / Trade-offs

- [Tablas anchas en móvil] → verificar desbordamiento global y conservación del desplazamiento interno.
- [Operaciones de inventario] → validar vistas y controles con datos aislados sin ejecutar movimientos destructivos.
