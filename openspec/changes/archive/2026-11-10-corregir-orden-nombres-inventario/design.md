# Design

## Context

Las columnas conservan IDs `productId` y `warehouseId` para filtrar por UUID y acceden a nombres relacionados para presentar al usuario. Los servicios ya realizan joins tenant-scoped.

## Goals / Non-Goals

**Goals:** Traducir IDs de columna a columnas de nombre relacionadas solo al construir ORDER BY.

**Non-Goals:** Cambiar parámetros de filtros, joins, orden histórico predeterminado o formato de exportación.

## Decisions

- Mapear `productId` a `products.name` y `warehouseId` a `warehouses.name` en los tres servicios.
- Mantener las condiciones de empresa existentes en los joins y el fallback para columnas físicas.
- Añadir una prueba de integración aislada con nombres inversos al orden de IDs y ambos sentidos.

## Risks / Trade-offs

- [Compatibilidad filtros/orden] → mantener intactos IDs de columnas y validar filtros por UUID.
- [Tenant] → usar exclusivamente los joins ya limitados a la empresa activa.
- [Kardex] → conservar orden por secuencia cuando no se solicita un orden distinto.
