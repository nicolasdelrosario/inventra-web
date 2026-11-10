# Design

## Context

Reportes filtra y exporta información de inventario; auditoría permite consultar eventos solo a administradores autorizados.

## Goals / Non-Goals

**Goals:** Consistencia editorial, navegación accesible y conservación de controles.

**Non-Goals:** Cambiar consultas, formatos, permisos, filtros o reglas de inventario.

## Decisions

- Reutilizar títulos, divisores y contenedores de las vistas operativas ya adaptadas, sin copiar la marca o paleta de Hallmark.
- Mantener tablas y formularios existentes; corregir solo problemas estructurales locales identificados durante la auditoría.

## Risks / Trade-offs

- [Tablas anchas] → comprobar que no exista desbordamiento global y que el desplazamiento interno funcione.
- [Datos protegidos] → usar entorno de prueba aislado y preservar autorización y separación por empresa.
