# Design

## Context

El resumen y las vistas de origen resuelven los permisos y la empresa activa en el servidor. Los listados de productos y almacenes incluyen los registros inactivos cuando se abren sin filtros, igual que las cifras del resumen.

## Goals

Mantener las cuatro métricas en la rejilla del resumen y permitir que cada nombre sirva de acceso al detalle autorizado. Mantener una selección de stock bajo común para la consulta agregada, la reconciliación de alertas y los reportes paginados o exportados.

## Decisions

- Reutilizar las rutas existentes. El enlace de stock bajo abre la sección de resultados del reporte o aplica `tipo=stock_low` en Alertas. Cada destino comprueba la sesión y sus permisos.
- Aplicar el filtro opcional de producto dentro de la consulta compartida antes de agregar existencias. El reporte conserva el orden, la paginación y la representación exacta de cantidades enteras.
- Hacer clicable el área completa de la métrica mediante su único enlace. El subrayado identifica el enlace y el contorno delimita su foco.

## Risks / Trade-offs

Un cambio de existencias entre la lectura del resumen y la apertura del detalle puede cambiar el resultado. Ambas vistas consultan los datos vigentes de la empresa con la misma regla de stock bajo.
