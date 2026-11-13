# Tasks

## 1. Toolbars y consumidores compartidos
- [x] 1.1 Ajustar reflujo, anchuras mínimas y distribución responsive de toolbars básica y avanzada, filtros, acciones, sort y opciones de tabla sin cambiar sus contratos.
- [x] 1.2 Revisar los 15 consumidores identificados y corregir únicamente composiciones locales que impidan adaptarse al ancho disponible.
- [x] 1.3 Confirmar que acciones condicionadas por permisos y opciones/alcances de exportación permanecen sin cambios.
- [x] 1.4 Revisar filtros y paginación de Reportes y Auditoría, que no usan las toolbars compartidas, y corregir problemas responsive confirmados.

## 2. Validación
- [x] 2.1 Verificar a 320, 390, 768, 1024 y desktop, con sidebar abierto y cerrado, incluyendo Movimientos con filtros básicos y avanzados; comprobar que no haya overflow, corte ni controles inoperables. Medidos además Productos, Stock, Lotes, Almacenes, Proveedores y Kardex; los detalles con datos no se probaron.
- [x] 2.2 Validar foco, nombres accesibles y uso por teclado de filtros, acciones, exportación y paginación.
- [x] 2.3 Ejecutar `pnpm lint` y `pnpm typecheck`, además de pruebas focalizadas existentes para los componentes afectados. `pnpm test`: 92 aprobadas, 21 omitidas; `pnpm build` exitoso.
