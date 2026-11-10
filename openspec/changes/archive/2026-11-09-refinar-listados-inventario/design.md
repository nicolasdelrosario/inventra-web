# Design

## Context

Los tres listados usan `Shell` y `DataTable`, compartidos por otras páginas; las consultas y acciones tienen sus propios permisos y filtros.

## Goals / Non-Goals

**Goals:** Jerarquía editorial operativa equivalente al dashboard y una presentación coherente en las tres páginas.

**Non-Goals:** Cambiar primitivas de tabla globales, cálculos, endpoints, permisos o el detalle de producto.

## Decisions

- Cambiar únicamente las envolturas y encabezados de las páginas de listados, conservando componentes de tabla y formularios. Frente a modificar `Shell` global, se evita alterar módulos fuera de este bloque.
- Usar títulos compactos, separadores finos y fondo semántico, como en el resumen y la portada, sin importar decoración ni contenido comercial de Hallmark.

## Risks / Trade-offs

- [Tablas anchas en móviles] → comprobar desbordamiento global y desplazamiento interno de las tablas sin ocultar columnas o acciones.
- [Estilos compartidos afectados por cambios no locales] → no modificar primitivas compartidas; verificar filtros y acciones existentes.
