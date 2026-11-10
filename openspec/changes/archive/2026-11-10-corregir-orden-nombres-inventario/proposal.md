# Proposal

## Why

En los listados poblados, las columnas Producto y Almacén muestran nombres, pero algunos servicios ordenan por UUID o ignoran la solicitud porque usan el ID de filtro en vez del nombre relacionado.

## What Changes

- Hacer que ordenar Producto y Almacén en stock, lotes y kardex ordene por los nombres visibles en ambos sentidos.
- Preservar filtros por ID, joins y aislamiento por empresa, orden predeterminado del kardex, paginación y exportaciones.
- Aceptación: con datos sintéticos de nombres no correlacionados con UUID, las tres vistas ordenan ascendente y descendente por los nombres visibles y mantienen el tenant activo.
- Fuera de alcance: cambiar IDs de filtro, datos, API o cualquier otra regla de dominio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna; es una corrección de implementación dentro de capacidades existentes.

## Impact

- Servicios de stock, lotes y kardex y pruebas de consultas; sin migraciones ni dependencias.
