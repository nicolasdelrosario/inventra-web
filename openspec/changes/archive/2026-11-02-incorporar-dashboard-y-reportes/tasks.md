## 1. Métricas y alcance

- [x] 1.1 Implementar conteos de productos, almacenes y alertas activas, y productos bajo su mínimo global; mantener omitida la valoración hasta acordar su fórmula y verificar las cifras con datos conocidos y aislados por tenant.
- [x] 1.2 Revisar `validar-aislamiento-multiempresa`, `unificar-operaciones-inventario`, `asegurar-kardex-e-historial` y `corregir-filtros-y-exportacion`; verificar que consultas usan fuentes canónicas y reglas de filtro/exportación.

## 2. Consultas de dashboard y reportes

- [x] 2.1 Implementar consultas agregadas solo para métricas aprobadas, filtradas por tenant; verificar cifras con datos conocidos y omitir cualquier métrica cuya fórmula siga pendiente.
- [x] 2.2 Implementar reportes de stock, movimientos, inventario por almacén/categoría y stock bajo con filtros pertinentes de fechas/producto/almacén; verificar paridad con stock/kardex y rechazo de referencias cross-tenant.
- [x] 2.3 Conectar consultas con páginas existentes de dashboard y ruta declarada de reportes sin cambios de rediseño; verificar los resultados observables para un usuario autorizado.

## 3. Exportación y verificación

- [x] 3.1 Reutilizar validación y exportación de `corregir-filtros-y-exportacion`; verificar que archivo y vista contienen exactamente el mismo conjunto tenant-scoped y no prometer formatos no soportados.
- [x] 3.2 Añadir pruebas de fórmulas, filtros, consistencia y exportación; ejecutar `pnpm lint` y `pnpm typecheck` (runner disponible: `pnpm test`, Node.js test runner).
